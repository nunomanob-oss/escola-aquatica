import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Check, Download, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import AppNav from "@/components/swim/AppNav";
import PageBackdrop from "@/components/swim/PageBackdrop";
import FilterChipRow from "@/components/swim/FilterChipRow";
import ClassGroupForm from "@/components/swim/avaliacoes/ClassGroupForm";
import {
  CRITERION_TYPES,
  DEFAULT_ASSESSMENT_TITLE,
  studentSummary,
  userMessage,
} from "@/components/swim/avaliacoes/assessmentMeta";
import { buildAssessmentXlsx, downloadAssessmentXlsx } from "@/components/swim/avaliacoes/exportXlsx";
import DriveButton from "@/components/swim/avaliacoes/DriveButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/use-toast";
import { entities } from "@/lib/entities";
import {
  deleteAssessment,
  deleteClassGroup,
  getClassGroup,
  saveAssessment,
} from "@/server/avaliacoes";

const fieldStyles = "bg-white/5 border-white/10 text-white placeholder:text-[#8fb4cc]";
const today = () => new Date().toISOString().slice(0, 10);

export default function AvaliacaoTurma({ turmaId }) {
  const navigate = useNavigate();
  const [group, setGroup] = useState(null);
  const [assessments, setAssessments] = useState([]);
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [activeId, setActiveId] = useState(null);
  const [draft, setDraft] = useState(null); // avaliação em edição
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  const load = useCallback(
    async (selectId) => {
      try {
        const res = await getClassGroup({ data: { id: turmaId } });
        setGroup(res.group);
        setAssessments(res.assessments);
        const next = res.assessments.find((a) => a.id === selectId) || res.assessments[0] || null;
        setActiveId(next?.id || null);
        setDraft(next ? structuredClone(next) : null);
        setDirty(false);
      } catch {
        setMissing(true);
      }
    },
    [turmaId]
  );

  useEffect(() => {
    entities.Level.list({ limit: 100 })
      .then((res) => setLevels([...(res.items || [])].sort((a, b) => (a.order_index || 0) - (b.order_index || 0))))
      .catch(() => setLevels([]));
    load().finally(() => setLoading(false));
  }, [load]);

  // Avisa antes de sair da página com notas por guardar.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const confirmDiscard = () => !dirty || window.confirm("Tens alterações por guardar. Queres descartá-las?");

  const selectAssessment = (id) => {
    if (id === activeId || !confirmDiscard()) return;
    const found = assessments.find((a) => a.id === id);
    setActiveId(id);
    setDraft(found ? structuredClone(found) : null);
    setDirty(false);
  };

  const startNew = () => {
    if (!confirmDiscard()) return;
    setActiveId("novo");
    setDraft({ id: null, title: DEFAULT_ASSESSMENT_TITLE, date: today(), scores: {}, notes: "" });
    setDirty(true);
  };

  const setScore = (studentId, criterionId, value) => {
    setDraft((prev) => {
      const row = { ...(prev.scores[studentId] || {}) };
      if (value === null || value === "") delete row[criterionId];
      else row[criterionId] = value;
      return { ...prev, scores: { ...prev.scores, [studentId]: row } };
    });
    setDirty(true);
  };

  const patchDraft = (change) => {
    setDraft((prev) => ({ ...prev, ...change }));
    setDirty(true);
  };

  const handleSave = async () => {
    if (!draft.title.trim()) {
      toast({ title: "Dá um título à avaliação.", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const saved = await saveAssessment({
        data: {
          id: draft.id || undefined,
          class_group_id: group.id,
          title: draft.title.trim(),
          date: draft.date || null,
          scores: draft.scores,
          notes: draft.notes?.trim() || null,
        },
      });
      await load(saved.id);
      toast({ title: "Avaliação guardada." });
    } catch (error) {
      toast({ title: userMessage(error, "Não foi possível guardar a avaliação."), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAssessment = async () => {
    if (!draft) return;
    if (!draft.id) {
      setDirty(false);
      await load();
      return;
    }
    if (!window.confirm(`Apagar a avaliação "${draft.title}"?`)) return;
    try {
      await deleteAssessment({ data: { id: draft.id } });
      await load();
    } catch {
      toast({ title: "Não foi possível apagar a avaliação.", variant: "destructive" });
    }
  };

  const handleDeleteGroup = async () => {
    if (!window.confirm(`Apagar a turma "${group.name}" e todas as suas avaliações?`)) return;
    try {
      await deleteClassGroup({ data: { id: group.id } });
      navigate({ to: "/avaliacoes" });
    } catch {
      toast({ title: "Não foi possível apagar a turma.", variant: "destructive" });
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await downloadAssessmentXlsx(group, draft);
    } catch {
      toast({ title: "Não foi possível gerar o ficheiro.", variant: "destructive" });
    } finally {
      setExporting(false);
    }
  };

  const chipItems = useMemo(() => {
    const items = assessments.map((a) => ({ value: a.id, label: a.title }));
    if (activeId === "novo") items.push({ value: "novo", label: draft?.title || "Nova avaliação" });
    return items;
  }, [assessments, activeId, draft?.title]);

  if (loading) {
    return (
      <Shell>
        <div className="flex justify-center py-20">
          <div className="w-10 h-10 border-4 border-[#0f2a3d] border-t-[#9fd8ff] rounded-full animate-spin" />
        </div>
      </Shell>
    );
  }

  if (missing || !group) {
    return (
      <Shell>
        <p className="text-[#8fb4cc] text-sm py-16 text-center">
          Esta turma não existe ou não é tua.{" "}
          <Link to="/avaliacoes" className="text-[#9fd8ff] underline">
            Voltar às turmas
          </Link>
        </p>
      </Shell>
    );
  }

  const ready = group.students.length > 0 && group.criteria.length > 0;
  const hasScale = group.criteria.some((c) => c.type === "escala");
  const hasENe = group.criteria.some((c) => c.type === "e_ne");

  return (
    <Shell>
      <header className="px-4 sm:px-8 pt-5 pb-4">
        <Link
          to="/avaliacoes"
          onClick={(event) => {
            if (!confirmDiscard()) event.preventDefault();
          }}
          className="inline-flex items-center gap-1 text-xs text-sky-100/70 hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Todas as turmas
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="page-eyebrow">
              {[group.level_id, group.season].filter(Boolean).join(" · ") || "Avaliação"}
            </p>
            <h1 className="text-3xl sm:text-4xl page-title text-white">{group.name}</h1>
            <p className="text-[#8fb4cc] text-sm mt-1">
              {group.students.length} alunos · {group.criteria.length} critérios
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setFormOpen(true)} className="glass-chip rounded-full">
              <Pencil className="w-4 h-4 mr-1" />
              Alunos e critérios
            </Button>
            <Button
              onClick={handleDeleteGroup}
              variant="ghost"
              size="icon"
              className="rounded-full text-sky-100/60 hover:text-white hover:bg-white/10"
              aria-label="Apagar turma"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      {!ready ? (
        <main className="px-4 sm:px-8 max-w-3xl mx-auto w-full">
          <div className="glass rounded-3xl border border-white/10 p-6 text-center text-sm text-sky-100/80">
            Para avaliar, a turma precisa de pelo menos um aluno e um critério.
            <div className="mt-4">
              <Button onClick={() => setFormOpen(true)} className="glass-chip-on font-semibold">
                <Plus className="w-4 h-4 mr-1" />
                Acrescentar alunos e critérios
              </Button>
            </div>
          </div>
        </main>
      ) : (
        <>
          <div className="flex items-center gap-2 pr-4 sm:pr-8">
            <div className="min-w-0 flex-1">
              <FilterChipRow items={chipItems} activeValue={activeId} onSelect={selectAssessment} />
            </div>
            <Button onClick={startNew} className="glass-chip-on font-semibold shrink-0 mb-2">
              <Plus className="w-4 h-4 mr-1" />
              Nova avaliação
            </Button>
          </div>

          <main className="px-4 sm:px-8 mt-3 w-full max-w-6xl mx-auto">
            {!draft ? (
              <p className="text-[#8fb4cc] text-sm py-16 text-center">
                Ainda não há avaliações desta turma. Começa com "Nova avaliação".
              </p>
            ) : (
              <div className="glass piscina-card rounded-3xl border border-white/10 p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-end gap-3">
                  <label className="flex-1 min-w-48 space-y-1">
                    <span className="text-[11px] uppercase tracking-wider text-[#9fd8ff]">Título</span>
                    <Input
                      value={draft.title}
                      onChange={(e) => patchDraft({ title: e.target.value })}
                      className={fieldStyles}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] uppercase tracking-wider text-[#9fd8ff]">Data</span>
                    <Input
                      type="date"
                      value={draft.date || ""}
                      onChange={(e) => patchDraft({ date: e.target.value })}
                      className={`${fieldStyles} w-40`}
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <Button onClick={handleSave} disabled={saving || !dirty} className="glass-chip-on font-semibold">
                      <Save className="w-4 h-4 mr-1" />
                      {saving ? "A guardar…" : dirty ? "Guardar" : "Guardado"}
                    </Button>
                    <Button
                      onClick={handleExport}
                      disabled={exporting}
                      className="glass-chip rounded-md"
                      title="Descarrega um Excel que abre diretamente no Google Sheets"
                    >
                      <Download className="w-4 h-4 mr-1" />
                      {exporting ? "A preparar…" : "Descarregar Excel"}
                    </Button>
                    <DriveButton build={() => buildAssessmentXlsx(group, draft)} />
                    <Button
                      onClick={handleDeleteAssessment}
                      variant="ghost"
                      size="icon"
                      className="text-sky-100/60 hover:text-white hover:bg-white/10"
                      aria-label="Apagar avaliação"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-white/10">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="bg-white/5">
                        <th className="sticky left-0 z-10 bg-[#0f2638] px-3 py-2 text-left align-bottom font-semibold text-[#d6ecf8] min-w-28 sm:min-w-44">
                          Aluno
                        </th>
                        {group.criteria.map((c, i) => (
                          <th
                            key={c.id}
                            className="px-2 py-2 text-center align-bottom font-normal text-[#d6ecf8]"
                            title={`${i + 1}. ${c.label}`}
                          >
                            <span className="mx-auto mb-1 flex h-6 w-6 items-center justify-center rounded-full bg-sky-200/15 text-xs font-semibold text-[#9fd8ff]">
                              {i + 1}
                            </span>
                            <span className="line-clamp-3 w-20 sm:w-28 text-[11px] leading-tight text-sky-100/70">{c.label}</span>
                          </th>
                        ))}
                        {hasENe ? (
                          <th className="px-3 py-2 text-center align-bottom font-semibold text-[#d6ecf8]">Executa</th>
                        ) : null}
                        {hasScale ? (
                          <th className="px-3 py-2 text-center align-bottom font-semibold text-[#d6ecf8]">Média</th>
                        ) : null}
                      </tr>
                    </thead>
                    <tbody>
                      {group.students.map((student) => {
                        const row = draft.scores[student.id] || {};
                        const { average: avg, executes, eNeTotal } = studentSummary(group.criteria, row);
                        return (
                          <tr key={student.id} className="border-t border-white/5 hover:bg-white/[0.03]">
                            <th
                              scope="row"
                              className="sticky left-0 z-10 bg-[#0f2638] px-3 py-2 text-left text-sm font-medium leading-tight text-white"
                            >
                              {student.number ? (
                                <span className="block text-[11px] tabular-nums text-[#8fb4cc] sm:mr-2 sm:inline">{student.number}</span>
                              ) : null}
                              {student.name}
                            </th>
                            {group.criteria.map((c) => (
                              <td key={c.id} className="px-2 py-1.5 text-center">
                                <ScoreCell
                                  type={c.type}
                                  value={row[c.id]}
                                  label={`${student.name}: ${c.label}`}
                                  onChange={(value) => setScore(student.id, c.id, value)}
                                />
                              </td>
                            ))}
                            {hasENe ? (
                              <td className="px-3 py-1.5 text-center font-semibold text-[#9fd8ff] tabular-nums">
                                {executes}/{eNeTotal}
                              </td>
                            ) : null}
                            {hasScale ? (
                              <td className="px-3 py-1.5 text-center font-semibold text-[#9fd8ff] tabular-nums">
                                {avg === null ? "–" : avg.toFixed(1).replace(".", ",")}
                              </td>
                            ) : null}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <details className="rounded-2xl glass-inset px-4 py-3 text-sm">
                  <summary className="cursor-pointer text-[11px] uppercase tracking-wider text-[#9fd8ff]">
                    {group.criteria_title || "Critérios"} ({group.criteria.length})
                  </summary>
                  <ol className="mt-2 space-y-1 text-sky-100/80">
                    {group.criteria.map((c, i) => (
                      <li key={c.id} className="flex gap-2">
                        <span className="w-5 shrink-0 text-right font-semibold text-[#9fd8ff]">{i + 1}</span>
                        <span>
                          {c.label} <span className="text-[11px] text-[#8fb4cc]">({CRITERION_TYPES[c.type]?.label})</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </details>

                <label className="block space-y-1">
                  <span className="text-[11px] uppercase tracking-wider text-[#9fd8ff]">Observações da turma</span>
                  <Textarea
                    value={draft.notes || ""}
                    onChange={(e) => patchDraft({ notes: e.target.value })}
                    rows={3}
                    placeholder="Ex.: turma homogénea; maior dificuldade na flutuação dorsal…"
                    className={`${fieldStyles} text-sm`}
                  />
                </label>
              </div>
            )}
          </main>
        </>
      )}

      <ClassGroupForm
        open={formOpen}
        onOpenChange={setFormOpen}
        levels={levels}
        group={group}
        onSaved={(saved) => setGroup(saved)}
      />
    </Shell>
  );
}

function Shell({ children }) {
  return (
    <div className="piscina relative isolate min-h-screen text-white pb-10">
      <PageBackdrop image="/exercicios/BIB-APF-001.webp" />
      <AppNav />
      {children}
    </div>
  );
}

// Uma célula da grelha, conforme o tipo do critério.
function ScoreCell({ type, value, label, onChange }) {
  if (type === "e_ne") {
    // Vazio → E → NE → vazio
    const next = value === "E" ? "NE" : value === "NE" ? null : "E";
    return (
      <button
        type="button"
        onClick={() => onChange(next)}
        aria-label={`${label}: ${value === "E" ? "executa" : value === "NE" ? "não executa" : "por avaliar"}`}
        className={`h-8 w-11 rounded-full text-xs font-bold transition-all active:scale-90 ${
          value === "E"
            ? "bg-emerald-300 text-emerald-950"
            : value === "NE"
              ? "bg-rose-300/90 text-rose-950"
              : "glass-chip"
        }`}
      >
        {value || "—"}
      </button>
    );
  }
  if (type === "escala") {
    return (
      <div className="inline-flex gap-1" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((n) => {
          const on = value === n;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(on ? null : n)}
              className={`h-7 w-7 rounded-full text-xs font-semibold transition-all active:scale-90 ${
                on ? "glass-chip-on" : "glass-chip"
              }`}
            >
              {n}
            </button>
          );
        })}
      </div>
    );
  }
  if (type === "sim_nao") {
    // Vazio → Atingido → Não atingido → vazio
    const next = value === true ? false : value === false ? null : true;
    return (
      <button
        type="button"
        onClick={() => onChange(next)}
        aria-label={`${label}: ${value === true ? "atingido" : value === false ? "não atingido" : "por avaliar"}`}
        className={`inline-flex items-center gap-1 rounded-full px-3 h-7 text-xs font-semibold transition-all active:scale-95 ${
          value === true
            ? "bg-emerald-300 text-emerald-950"
            : value === false
              ? "bg-rose-300/90 text-rose-950"
              : "glass-chip"
        }`}
      >
        {value === true ? <Check className="w-3.5 h-3.5" /> : value === false ? <X className="w-3.5 h-3.5" /> : null}
        {value === true ? "Atingido" : value === false ? "Não" : "—"}
      </button>
    );
  }
  return (
    <Input
      value={value || ""}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      className={`${fieldStyles} h-7 text-xs min-w-32`}
    />
  );
}
