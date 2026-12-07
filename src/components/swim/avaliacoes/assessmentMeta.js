// Tipos de resposta de um critério de avaliação.
// "E / NE" (Executa / Não executa) é o usado nas avaliações diagnósticas do clube.
export const CRITERION_TYPES = {
  e_ne: { label: "E / NE", hint: "Executa ou Não executa" },
  escala: { label: "Escala 1 a 5", hint: "1 = ainda não, 5 = domina" },
  sim_nao: { label: "Atingido / Não", hint: "Atingido ou não atingido" },
  texto: { label: "Nota livre", hint: "Comentário curto" },
};

export const DEFAULT_CRITERION_TYPE = "e_ne";
export const DEFAULT_ASSESSMENT_TITLE = "Avaliação Diagnóstica da Turma";

export const newId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

// Valor de uma célula em texto, igual na grelha e no Excel.
export function formatScore(type, value) {
  if (value === undefined || value === null || value === "") return "";
  if (type === "sim_nao") return value ? "Atingido" : "Não atingido";
  return String(value);
}

// Resumo de um aluno: média das escalas e quantos critérios E / NE executa.
export function studentSummary(criteria, row) {
  const scale = criteria
    .filter((c) => c.type === "escala")
    .map((c) => row?.[c.id])
    .filter((v) => typeof v === "number");
  const eNe = criteria.filter((c) => c.type === "e_ne");
  return {
    average: scale.length ? scale.reduce((a, b) => a + b, 0) / scale.length : null,
    executes: eNe.filter((c) => row?.[c.id] === "E").length,
    eNeTotal: eNe.length,
  };
}

// "16517 Guilherme Neiva" ou "16517<tab>Guilherme Neiva" (colado do Excel) -> { number, name }
export function parseStudentLine(line) {
  const match = line.match(/^\s*(\d{1,10})(?:[.,]0+)?[\s\t;,-]+(.+)$/);
  if (match) return { number: match[1], name: match[2].trim().replace(/\s+/g, " ") };
  return { number: null, name: line.trim().replace(/\s+/g, " ") };
}

// Mensagem de erro para o professor: as do servidor em português passam; as de validação
// (JSON técnico, ex.: um nome demasiado comprido) dão lugar a uma mensagem simples.
export function userMessage(error, fallback) {
  const message = (error?.message || "").trim();
  if (!message) return fallback;
  if (/^[\[{]/.test(message)) {
    // Erros de validação chegam como JSON com a lista de problemas; mostra as mensagens em português.
    try {
      const issues = JSON.parse(message);
      const texts = (Array.isArray(issues) ? issues : [issues])
        .map((issue) => issue?.message)
        .filter((text) => text && !/^(Invalid|Too|Expected|String|Required|Number)/i.test(text));
      if (texts.length) return texts.join(" ");
    } catch {
      // não era JSON: segue para a mensagem simples
    }
    if (/too_big|too big|max/i.test(message)) return `${fallback} Há algum texto demasiado comprido.`;
    return fallback;
  }
  return message;
}
