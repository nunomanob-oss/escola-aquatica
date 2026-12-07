// Tipos de resposta de um critério de avaliação.
export const CRITERION_TYPES = {
  escala: { label: "Escala 1 a 5", hint: "1 = ainda não, 5 = domina" },
  sim_nao: { label: "Atingido / Não", hint: "Atingido ou não atingido" },
  texto: { label: "Nota livre", hint: "Comentário curto" },
};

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

// Média das escalas de um aluno (ou null se não tiver nenhuma preenchida).
export function studentAverage(criteria, row) {
  const values = criteria
    .filter((c) => c.type === "escala")
    .map((c) => row?.[c.id])
    .filter((v) => typeof v === "number");
  if (!values.length) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}
