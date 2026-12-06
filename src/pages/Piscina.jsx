import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, BookOpen, CalendarDays, ClipboardList, Layers, Waves } from "lucide-react";
import { entities } from "@/lib/entities";
import AppNav from "@/components/swim/AppNav";
import ExerciseDetailDialog from "@/components/swim/ExerciseDetailDialog";
import { Image } from "@/components/ui/image";
import { CACHE_KEYS, fetchAll, loadWithCache } from "@/components/swim/offlineCache";
import { monthName, seasonMonth } from "@/components/swim/niveis/calendar";
import PoolScene from "@/components/swim/piscina/PoolScene";
import { CountUp, Donut, Gauge, MonthBars, Pins, Sparkline } from "@/components/swim/piscina/Charts";
import { buildLanes, cumulative, exercisesBySource, lessonsPerMonth, overallCoverage } from "@/components/swim/piscina/stats";

// Painel "Piscina": vista aérea com uma pista por nível e cartões de vidro com os números da época
// (inspirado num vídeo de conceito de painel escuro sobre uma foto aérea).

const METRICS = [
  { key: "coverage", label: "Cobertura" },
  { key: "month", label: "Este mês" },
  { key: "lessons", label: "Aulas" },
  { key: "last", label: "Última aula" },
];

const shortDate = (iso) => (iso ? iso.slice(5).split("-").reverse().join("/") : "—");

function formatMetric(lane, metric) {
  if (metric === "month") return `${lane.monthCount} cont.`;
  if (metric === "lessons") return `${lane.lessons} ${lane.lessons === 1 ? "aula" : "aulas"}`;
  if (metric === "last") return shortDate(lane.lastDate);
  return `${Math.round(lane.coverage * 100)}%`;
}

function seasonLabel(date = new Date()) {
  const y = date.getFullYear();
  const start = date.getMonth() >= 7 ? y : y - 1;
  return `${start}/${String(start + 1).slice(2)}`;
}

function useNarrow() {
  const query = "(max-width: 639px)";
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setNarrow(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return narrow;
}

const glass =
  "piscina-card rounded-3xl border border-white/10 bg-[#0d2233]/55 backdrop-blur-xl shadow-[0_20px_60px_-20px_rgba(0,0,0,0.6)]";

function Card({ title, subtitle, children, className = "", delay = 0, action }) {
  return (
    <section className={`${glass} p-5 min-w-0 ${className}`} style={{ animationDelay: `${delay}ms` }}>
      {(title || action) && (
        <header className="mb-3 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-base font-medium text-white">{title}</h2>}
            {subtitle && <p className="text-[11px] text-sky-100/45 mt-0.5">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

function Kpi({ label, value, badge, icon: Icon, children }) {
  return (
    <div className="rounded-2xl bg-white/[0.04] border border-white/5 p-3.5 flex flex-col gap-2 min-w-0">
      <div className="flex items-center justify-between text-[11px] text-sky-100/55">
        <span className="truncate">{label}</span>
        {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-light text-white">
          <CountUp value={value} />
        </span>
        {badge && (
          <span className="rounded-full bg-sky-300/15 px-2 py-0.5 text-[10px] font-medium text-sky-200">{badge}</span>
        )}
      </div>
      {children}
    </div>
  );
}

// Ficha com a ilustração do exercício (o equivalente à foto do "Stand 07" no vídeo).
function LaneCard({ lane, exercise, onOpenExercise, onOpenLevel, month }) {
  if (!lane) return null;
  const pct = Math.round(lane.coverage * 100);
  const status = lane.total && lane.given === lane.total ? "Época cumprida" : lane.next ? "Próximo conteúdo" : "Sem conteúdos";
  return (
    <div key={lane.code} className={`${glass} piscina-pop overflow-hidden w-full`}>
      <div className="relative aspect-[4/3] bg-[#0a1c2a]">
        {exercise?.image_diagram ? (
          <Image src={exercise.image_diagram} alt={exercise.title} className="w-full h-full" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-sky-100/30">
            <Waves className="w-10 h-10" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0d2233] via-transparent to-transparent" />
        <span className="absolute top-3 left-3 rounded-full bg-sky-200 px-2.5 py-0.5 text-[10px] font-semibold text-[#06243a]">
          {status}
        </span>
      </div>
      <div className="p-4 -mt-8 relative">
        <p className="text-[11px] text-sky-100/60">
          Pista {lane.code} · {lane.level.age_range || lane.level.stage || ""}
        </p>
        <h3 className="text-white font-medium leading-snug line-clamp-2">{lane.next?.title || lane.level.name}</h3>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-light text-white">{pct}%</span>
          <span className="text-[11px] text-sky-100/55">
            {lane.given} de {lane.total} conteúdos dados · {lane.monthCount} em {monthName(month)}
          </span>
        </div>
        <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div className="h-full rounded-full bg-gradient-to-r from-sky-500 to-sky-200 transition-all duration-700" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => exercise && onOpenExercise(exercise)}
            disabled={!exercise}
            className="rounded-full bg-white/10 px-3 py-2 text-xs font-medium text-sky-50 hover:bg-white/15 disabled:opacity-40"
          >
            Ver exercício
          </button>
          <button
            type="button"
            onClick={() => onOpenLevel(lane.code)}
            className="rounded-full bg-sky-300 px-3 py-2 text-xs font-semibold text-[#06243a] hover:bg-sky-200 flex items-center justify-center gap-1"
          >
            Abrir nível <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Piscina() {
  const navigate = useNavigate();
  const narrow = useNarrow();
  const [levels, setLevels] = useState([]);
  const [contents, setContents] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [summaries, setSummaries] = useState([]);
  const [sheets, setSheets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(0);
  const [metric, setMetric] = useState("coverage");
  const [openExercise, setOpenExercise] = useState(null);
  const month = seasonMonth();

  useEffect(() => {
    const items = (res) => (Array.isArray(res) ? res : res.items || []);
    Promise.all([
      loadWithCache(CACHE_KEYS.levels, async () => items(await entities.Level.list({ limit: 100 }))).catch(() => []),
      loadWithCache("swim_cache_level_contents", async () =>
        items(await entities.LevelContent.list({ limit: 1000, sort: "order_index" }))
      ).catch(() => []),
      loadWithCache(CACHE_KEYS.exercises, () => fetchAll(entities.Exercise, {}, "order_index")).catch(() => []),
      loadWithCache(CACHE_KEYS.summaries, () => fetchAll(entities.ClassSummary, {}, "-date")).catch(() => []),
      loadWithCache(CACHE_KEYS.sheets, () => fetchAll(entities.WorkoutSheet, {}, "-session_date")).catch(() => []),
    ])
      .then(([l, c, e, s, w]) => {
        setLevels(l);
        setContents(c);
        setExercises(e);
        setSummaries(s);
        setSheets(w);
        const saved = localStorage.getItem("niveis_active_level");
        const lanes = buildLanes(l, c, s, month);
        const idx = lanes.findIndex((x) => x.code === saved);
        if (idx >= 0) setSelected(idx);
      })
      .finally(() => setLoading(false));
  }, [month]);

  const lanes = useMemo(() => buildLanes(levels, contents, summaries, month), [levels, contents, summaries, month]);
  const exercisesByCode = useMemo(
    () => Object.fromEntries(exercises.filter((e) => e.code).map((e) => [e.code, e])),
    [exercises]
  );
  const perMonth = useMemo(() => lessonsPerMonth(summaries), [summaries]);
  const bySource = useMemo(() => exercisesBySource(exercises), [exercises]);
  const coverage = useMemo(() => overallCoverage(lanes), [lanes]);
  const monthContents = lanes.reduce((n, l) => n + l.monthCount, 0);
  const recent = [...summaries].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 4);
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = [...sheets].filter((s) => s.session_date && s.session_date >= today).sort((a, b) => a.session_date.localeCompare(b.session_date));
  const featuredSheet = upcoming[0] || [...sheets].sort((a, b) => String(b.session_date).localeCompare(String(a.session_date)))[0];

  const lane = lanes[selected];
  const laneExercise = lane?.next ? (lane.next.exercise_codes || []).map((c) => exercisesByCode[c]).find(Boolean) : null;

  const openLevel = (code) => {
    localStorage.setItem("niveis_active_level", code);
    navigate({ to: "/niveis" });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#061521] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-sky-900 border-t-sky-300 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="piscina relative isolate min-h-screen text-white pb-10">
      {/* Fundo: a ilustração da pista escolhida, desfocada e escurecida (como a foto aérea do vídeo). */}
      <div
        key={laneExercise?.image_diagram || "none"}
        aria-hidden="true"
        className="piscina-backdrop"
        style={laneExercise?.image_diagram ? { backgroundImage: `url(${laneExercise.image_diagram})` } : undefined}
      />
      <div className="max-w-7xl mx-auto">
        <AppNav theme="pool" />
      </div>

      <div className="px-4 sm:px-8 pt-6 max-w-7xl mx-auto">
        <header className="piscina-card flex flex-wrap items-end justify-between gap-3 mb-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.25em] text-sky-200/60">Época {seasonLabel()}</p>
            <h1 className="text-3xl sm:text-4xl font-light tracking-tight">
              Piscina <span className="text-sky-100/40">· {monthName(month)}</span>
            </h1>
          </div>
          <div className="flex gap-1.5 overflow-x-auto" role="group" aria-label="O que mostrar em cada pista">
            {METRICS.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setMetric(m.key)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap border transition-colors ${
                  metric === m.key
                    ? "bg-sky-200 text-[#06243a] border-sky-100"
                    : "bg-white/5 text-sky-100/80 border-white/10 hover:bg-white/10"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </header>

        {lanes.length === 0 ? (
          <p className="text-sky-100/60 text-sm py-16 text-center">Ainda não há níveis com conteúdos. Corre o seed da base de dados.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px] items-start">
            <div className={`${glass} p-2 sm:p-3 overflow-hidden`}>
              <div className={narrow ? "max-w-[360px] mx-auto" : ""}>
                <PoolScene
                  lanes={lanes}
                  selected={selected}
                  onSelect={setSelected}
                  vertical={narrow}
                  metric={metric}
                  formatMetric={formatMetric}
                />
              </div>
            </div>
            <LaneCard
              lane={lane}
              exercise={laneExercise}
              month={month}
              onOpenExercise={setOpenExercise}
              onOpenLevel={openLevel}
            />
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Card title="Resumo da época" subtitle={`Sumários e conteúdos até ${monthName(month)}`} className="md:col-span-2 xl:col-span-1 xl:row-span-2" delay={80}>
            <div className="grid grid-cols-2 gap-3">
              <Kpi label="Aulas dadas" value={summaries.length} icon={CalendarDays} badge={perMonth.find((p) => p.month === month)?.value ? "Em dia" : null}>
                <Sparkline values={cumulative(perMonth)} />
              </Kpi>
              <Kpi label="Fichas de treino" value={sheets.length} icon={ClipboardList} badge={upcoming.length ? `${upcoming.length} a seguir` : null}>
                <Pins values={lanes.map((l) => sheets.filter((s) => s.level_id === l.code).length)} labels={lanes.map((l) => l.code)} />
              </Kpi>
              <Kpi label="Conteúdos do mês" value={monthContents} icon={Layers}>
                <Sparkline values={lanes.map((l) => l.monthCount)} />
              </Kpi>
              <div className="rounded-2xl bg-white/[0.04] border border-white/5 p-3.5 flex flex-col justify-between">
                <div className="flex items-center justify-between text-[11px] text-sky-100/55">
                  <span>Conteúdos dados</span>
                  <BookOpen className="w-3.5 h-3.5" />
                </div>
                <Gauge ratio={coverage.ratio} label={`${coverage.given} de ${coverage.total}`} />
              </div>
            </div>

            {featuredSheet && (
              <div className="mt-3 rounded-2xl bg-white/[0.04] border border-white/5 p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] text-sky-100/45">
                      {featuredSheet.session_date && featuredSheet.session_date >= today ? "Próxima ficha" : "Última ficha"} ·{" "}
                      {shortDate(featuredSheet.session_date)}
                    </p>
                    <p className="text-sm text-white truncate">{featuredSheet.title}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-sky-300/15 px-2 py-0.5 text-[10px] font-semibold text-sky-200">
                    {featuredSheet.level_id}
                  </span>
                </div>
                <p className="mt-2 text-[10px] text-sky-100/45">
                  Partes {(featuredSheet.sections || []).length}
                  {featuredSheet.total_distance ? ` · ${featuredSheet.total_distance} m` : ""}
                </p>
                <div className="mt-1.5 flex gap-1.5">
                  {(featuredSheet.sections || []).map((s, i) => (
                    <span
                      key={`${s.title}-${i}`}
                      title={s.title}
                      className="piscina-seg h-3.5 flex-1 rounded-md bg-gradient-to-b from-sky-300 to-sky-500"
                      style={{ animationDelay: `${400 + i * 120}ms` }}
                    />
                  ))}
                </div>
                <button type="button" onClick={() => navigate({ to: "/aulas" })} className="mt-3 text-[11px] text-sky-200 hover:text-white flex items-center gap-1">
                  Ver aulas <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            )}
          </Card>

          <Card title="Exercícios por origem" subtitle="Programa do clube, biblioteca e personalizados" delay={160}>
            <Donut items={bySource} centerLabel="Exercícios" />
          </Card>

          <Card title="Aulas por mês" subtitle="Sumários registados na época" delay={240}>
            <MonthBars series={perMonth} highlight={month} />
          </Card>

          <Card
            title="Sumários recentes"
            className="md:col-span-2"
            delay={320}
            action={
              <button type="button" onClick={() => openLevel(lane?.code || "A1")} className="text-[11px] text-sky-200/80 hover:text-white">
                Ver níveis
              </button>
            }
          >
            {recent.length === 0 ? (
              <p className="text-sm text-sky-100/50">Ainda sem sumários. Marca conteúdos em Níveis e guarda o sumário da aula.</p>
            ) : (
              <ul className="divide-y divide-white/5">
                {recent.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 py-2.5">
                    <span className="w-9 h-9 shrink-0 rounded-full bg-sky-200/90 text-[#06243a] text-[11px] font-bold flex items-center justify-center">
                      {s.level_id}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-white">
                        {s.level_id} · {(s.content_ids || []).length} conteúdos
                      </p>
                      <p className="text-[11px] text-sky-100/45 truncate">{s.notes || "Sem notas"}</p>
                    </div>
                    <span className="text-[10px] text-sky-100/40">{shortDate(s.date)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <ExerciseDetailDialog exercise={openExercise} onClose={() => setOpenExercise(null)} levels={levels} onDuplicated={() => {}} />
    </div>
  );
}
