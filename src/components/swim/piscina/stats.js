// Números do painel Piscina, calculados a partir dos dados que a app já guarda:
// níveis, conteúdos por nível, sumários de aula e fichas de treino.
import { SEASON_MONTHS, contentStatus, seasonMonth } from "../niveis/calendar";

const BY_JS_MONTH = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Set", "Set", "Out", "Nov", "Dez"];
const monthOf = (isoDate) => BY_JS_MONTH[Number(String(isoDate).slice(5, 7)) - 1];

// Uma pista por nível com conteúdos: cobertura (conteúdos já dados em sumários),
// conteúdos do mês, aulas dadas e o próximo conteúdo ainda por dar.
export function buildLanes(levels, contents, summaries, month = seasonMonth()) {
  const withContents = new Set(contents.map((c) => c.level_code));
  return levels
    .filter((l) => withContents.has(l.code))
    .sort((a, b) => (a.order_index || 0) - (b.order_index || 0))
    .map((level) => {
      const own = contents
        .filter((c) => c.level_code === level.code)
        .sort((a, b) => (a.order_index || 0) - (b.order_index || 0));
      const ownIds = new Set(own.map((c) => c.id));
      const levelSummaries = summaries.filter((s) => s.level_id === level.code);
      const given = new Set(levelSummaries.flatMap((s) => s.content_ids || []).filter((id) => ownIds.has(id)));
      const thisMonth = own.filter((c) => contentStatus(c, month) !== "off");
      const next = thisMonth.find((c) => !given.has(c.id)) || own.find((c) => !given.has(c.id)) || null;
      const lastDate = levelSummaries.map((s) => s.date).sort().pop() || null;
      return {
        code: level.code,
        level,
        total: own.length,
        given: given.size,
        coverage: own.length ? given.size / own.length : 0,
        monthCount: thisMonth.length,
        lessons: levelSummaries.length,
        lastDate,
        next,
      };
    });
}

// Aulas por mês da época (sumários), de setembro a julho.
export function lessonsPerMonth(summaries) {
  const counts = Object.fromEntries(SEASON_MONTHS.map((m) => [m, 0]));
  for (const s of summaries) {
    const m = monthOf(s.date);
    if (m in counts) counts[m] += 1;
  }
  return SEASON_MONTHS.map((m) => ({ month: m, value: counts[m] }));
}

// Aulas acumuladas, para o mini-gráfico do cartão "Aulas dadas".
export function cumulative(series) {
  let total = 0;
  return series.map((p) => (total += p.value));
}

// Exercícios por origem: programa do clube (CFP), biblioteca técnica e personalizados.
export function exercisesBySource(exercises) {
  let cfp = 0;
  let custom = 0;
  let library = 0;
  for (const e of exercises) {
    if (e.is_custom) custom += 1;
    else if (e.source === "CFP") cfp += 1;
    else library += 1;
  }
  return [
    { key: "cfp", label: "Programa CFP", value: cfp },
    { key: "library", label: "Biblioteca", value: library },
    { key: "custom", label: "Personalizados", value: custom },
  ];
}

// Cobertura geral da época: conteúdos dados sobre o total, em todas as pistas.
export function overallCoverage(lanes) {
  const total = lanes.reduce((n, l) => n + l.total, 0);
  const given = lanes.reduce((n, l) => n + l.given, 0);
  return { total, given, ratio: total ? given / total : 0 };
}
