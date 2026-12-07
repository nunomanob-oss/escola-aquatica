import { DEFAULT_ASSESSMENT_TITLE, formatScore } from "./assessmentMeta";

// Gera o Excel no formato das avaliações diagnósticas do clube (o mesmo dos ficheiros do Nuno):
// uma folha por turma, título e observações da turma em cima, "Exercício de Critério",
// colunas Nº Sócio | Aluno | 1 … n, respostas E / NE. Abre diretamente no Google Sheets.
// O exceljs só é carregado quando o professor carrega no botão.

const DARK = "FF274E13";
const GREEN = "FF38761D";
const WHITE = "FFFFFFFF";
const FONT = { name: "Roboto", size: 10 };
const thin = { style: "thin", color: { argb: "FF000000" } };
const border = { top: thin, left: thin, bottom: thin, right: thin };

export const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

// Uma turma e uma avaliação -> { blob, name } (para descarregar ou guardar no Drive).
export async function buildAssessmentXlsx(group, assessment) {
  const workbook = await newWorkbook();
  addSheet(workbook, group, assessment, new Set());
  const title = assessment?.title || DEFAULT_ASSESSMENT_TITLE;
  return {
    blob: await toBlob(workbook),
    name: `${fileBase(title)}-${fileBase(group.name)}.xlsx`,
    title: `${title} — ${group.name}`,
  };
}

// Várias turmas -> um ficheiro com uma folha por turma. items: [{ group, assessment }]
export async function buildManyXlsx(items, title = DEFAULT_ASSESSMENT_TITLE) {
  const workbook = await newWorkbook();
  const used = new Set();
  for (const { group, assessment } of items) addSheet(workbook, group, assessment, used);
  return {
    blob: await toBlob(workbook),
    name: `${fileBase(title)}-todas-as-turmas.xlsx`,
    title: `${title} — todas as turmas`,
  };
}

export async function downloadAssessmentXlsx(group, assessment) {
  downloadBlob(await buildAssessmentXlsx(group, assessment));
}

export async function downloadManyXlsx(items, title) {
  downloadBlob(await buildManyXlsx(items, title));
}

async function newWorkbook() {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Escola Aquática";
  workbook.created = new Date();
  return workbook;
}

function addSheet(workbook, group, assessment, usedNames) {
  const sheet = workbook.addWorksheet(sheetName(group.name, usedNames));
  const criteria = group.criteria;
  const lastCol = Math.max(3 + criteria.length, 4);
  const scores = assessment?.scores || {};

  sheet.getColumn(1).width = 1.14;
  sheet.getColumn(2).width = 10;
  sheet.getColumn(3).width = 42.43;
  criteria.forEach((c, i) => {
    // Critérios na vertical: cada linha leva ~26 caracteres; critérios longos precisam de colunas mais largas.
    const lines = Math.ceil((c.label.length + 3) / 26);
    sheet.getColumn(4 + i).width = c.type === "texto" ? 24 : Math.max(12.57, lines * 2.6 + 1.5);
  });
  sheet.pageSetup = { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 };

  const style = (cell, { fill, color, bold, align = "center", wrap = true, valign = "middle", rotate } = {}) => {
    cell.font = { ...FONT, bold: Boolean(bold), color: color ? { argb: color } : undefined };
    if (fill) cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fill } };
    cell.alignment = { horizontal: align, vertical: valign, wrapText: wrap, ...(rotate ? { textRotation: rotate } : {}) };
    cell.border = border;
  };
  const band = (row, from, to, value, opts) => {
    sheet.mergeCells(row, from, row, to);
    const cell = sheet.getCell(row, from);
    cell.value = value;
    for (let col = from; col <= to; col++) style(sheet.getCell(row, col), opts);
  };

  // Título e observações da turma.
  band(2, 2, 4, (assessment?.title || DEFAULT_ASSESSMENT_TITLE).toUpperCase(), { fill: DARK, color: WHITE, bold: true });
  band(3, 2, 4, assessment?.notes || "", { align: "left" });
  sheet.getRow(3).height = 136.5;

  // Cabeçalho dos critérios.
  band(5, 2, lastCol, (group.criteria_title || "Critérios").toUpperCase(), { fill: DARK, color: WHITE, bold: true });
  band(6, 2, lastCol, "Exercício de Critério", { fill: GREEN, color: WHITE });
  const header = sheet.getRow(7);
  header.height = 144.75;
  header.getCell(2).value = "Nº Sócio";
  header.getCell(3).value = "Aluno";
  style(header.getCell(2), { fill: GREEN, color: WHITE, valign: "bottom" });
  style(header.getCell(3), { fill: GREEN, color: WHITE, valign: "bottom" });
  // Critérios na vertical, como nos ficheiros do clube.
  criteria.forEach((c, i) => {
    const cell = header.getCell(4 + i);
    cell.value = `${i + 1} ${c.label}`;
    style(cell, { rotate: 90, valign: "bottom" });
  });

  // Alunos.
  group.students.forEach((student, index) => {
    const row = sheet.getRow(8 + index);
    const answers = scores[student.id] || {};
    const number = student.number && /^\d+$/.test(student.number) ? Number(student.number) : student.number || null;
    row.getCell(2).value = number;
    row.getCell(3).value = student.name;
    style(row.getCell(2));
    style(row.getCell(3), { align: "left", wrap: false });
    criteria.forEach((c, i) => {
      const cell = row.getCell(4 + i);
      const value = answers[c.id];
      cell.value = c.type === "escala" ? value ?? null : formatScore(c.type, value) || null;
      style(cell, { align: c.type === "texto" ? "left" : "center" });
    });
  });

  // Cores das respostas (verde = E / Atingido, vermelho = NE / Não atingido), com formatação
  // condicional: as cores também mudam quando se edita a célula no Google Sheets ou no Excel.
  // Vai além dos alunos atuais para apanhar alunos acrescentados depois na folha.
  if (criteria.length) {
    const lastRow = 8 + Math.max(group.students.length, 1) - 1 + 30;
    const ref = `${colLetter(4)}8:${colLetter(3 + criteria.length)}${lastRow}`;
    const fill = (argb) => ({ fill: { type: "pattern", pattern: "solid", bgColor: { argb }, fgColor: { argb } } });
    sheet.addConditionalFormatting({
      ref,
      rules: [
        { type: "cellIs", operator: "equal", formulae: ['"E"'], priority: 1, style: { ...fill("FFB7E1CD"), font: { color: { argb: "FF0B5D1E" }, bold: true } } },
        { type: "cellIs", operator: "equal", formulae: ['"NE"'], priority: 2, style: { ...fill("FFF4C7C3"), font: { color: { argb: "FF9C0006" }, bold: true } } },
        { type: "cellIs", operator: "equal", formulae: ['"Atingido"'], priority: 3, style: fill("FFB7E1CD") },
        { type: "cellIs", operator: "equal", formulae: ['"Não atingido"'], priority: 4, style: fill("FFF4C7C3") },
      ],
    });
  }
}

// 1 -> A, 27 -> AA
function colLetter(n) {
  let s = "";
  for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

async function toBlob(workbook) {
  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer], { type: XLSX_MIME });
}

function downloadBlob({ blob, name }) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Nomes de folha no Excel: no máximo 31 caracteres, sem : \ / ? * [ ] e sem repetir.
function sheetName(name, used) {
  const base = (name || "Turma").replace(/[:\\/?*[\]]/g, " ").replace(/\s+/g, " ").trim().slice(0, 31) || "Turma";
  let candidate = base;
  for (let n = 2; used.has(candidate.toLowerCase()); n++) candidate = `${base.slice(0, 27)} (${n})`;
  used.add(candidate.toLowerCase());
  return candidate;
}

function fileBase(s) {
  return (
    (s || "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-zA-Z0-9+]+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase() || "avaliacao"
  );
}
