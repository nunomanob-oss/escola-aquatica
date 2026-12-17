import { DEFAULT_ASSESSMENT_TITLE, newId } from "./assessmentMeta";

// Lê Excel no formato das avaliações diagnósticas do clube: cada folha é uma turma.
// Procura a linha com "Nº Sócio" | "Aluno"; os critérios estão à direita, os alunos por baixo.
// Por cima: título (ex.: "AVALIAÇÃO DIAGNÓSTICA DA TURMA"), observações e "AVALIAÇÃO FINAL DE …".
// Tudo é lido no browser; nada é enviado até o professor confirmar a importação.
export async function parseAssessmentWorkbook(file, levels = []) {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await file.arrayBuffer());
  const result = [];

  workbook.eachSheet((sheet) => {
    const headerRow = findHeaderRow(sheet);
    if (!headerRow) return;
    const { row: r, numberCol, nameCol } = headerRow;

    const criteria = [];
    for (let col = nameCol + 1; col <= sheet.columnCount; col++) {
      const label = text(sheet.getCell(r, col).value).replace(/^\d+\s*[.)-]?\s+/, "").replace(/\s+/g, " ");
      if (!label) break;
      criteria.push({ id: newId(), label, type: "e_ne", col });
    }
    if (!criteria.length) return;

    const students = [];
    const scores = {};
    for (let row = r + 1; row <= sheet.rowCount; row++) {
      const name = text(sheet.getCell(row, nameCol).value).replace(/\s+/g, " ");
      if (!name) continue;
      const rawNumber = numberCol ? text(sheet.getCell(row, numberCol).value) : "";
      const student = { id: newId(), name, number: rawNumber.replace(/[.,]0+$/, "") || null };
      students.push(student);
      const answers = {};
      for (const c of criteria) {
        const value = text(sheet.getCell(row, c.col).value).toUpperCase();
        if (value === "E" || value === "NE") answers[c.id] = value;
      }
      if (Object.keys(answers).length) scores[student.id] = answers;
    }

    // Linhas por cima do cabeçalho (de baixo para cima): "Exercício de Critério", título dos critérios,
    // observações, título da avaliação.
    const above = [];
    for (let row = r - 1; row >= 1; row--) {
      const value = text(sheet.getCell(row, numberCol || nameCol).value);
      if (value) above.push(value);
    }
    const withoutLabel = above.filter((v) => !/^exerc[ií]cio de crit[ée]rio$/i.test(v));
    const criteriaTitle = withoutLabel[0] ? capitalise(withoutLabel[0]) : null;
    const notes = withoutLabel.length >= 3 ? withoutLabel[1] : null;
    const title = withoutLabel.length >= 2 ? capitalise(withoutLabel[withoutLabel.length - 1]) : DEFAULT_ASSESSMENT_TITLE;

    const name = sheet.name.replace(/\s+/g, " ").trim();
    result.push({
      group: {
        name,
        level_id: guessLevel(name, levels),
        criteria_title: criteriaTitle,
        students,
        criteria: criteria.map(({ col, ...c }) => c),
      },
      assessment: students.length && Object.keys(scores).length ? { title, notes, scores } : null,
    });
  });

  return result;
}

function findHeaderRow(sheet) {
  for (let row = 1; row <= Math.min(sheet.rowCount, 30); row++) {
    let numberCol = null;
    let nameCol = null;
    for (let col = 1; col <= Math.min(sheet.columnCount, 10); col++) {
      const value = text(sheet.getCell(row, col).value).toLowerCase();
      if (/^n[º°o.]?\s*(de\s*)?s[óo]cio$/.test(value)) numberCol = col;
      if (value === "aluno" || value === "nome" || value === "nome do aluno") nameCol = col;
    }
    if (nameCol) return { row, numberCol, nameCol };
  }
  return null;
}

// Valor de uma célula em texto (inclui texto rico e fórmulas).
function text(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") {
    if (Array.isArray(value.richText)) return value.richText.map((t) => t.text).join("").trim();
    if ("result" in value) return text(value.result);
    if ("text" in value) return String(value.text).trim();
  }
  return String(value).trim();
}

// "AVALIAÇÃO FINAL DE A1" -> "Avaliação final de A1"
function capitalise(s) {
  const lower = s.toLowerCase();
  return (lower[0].toUpperCase() + lower.slice(1)).replace(/\b(de|da) ([a-d]\d?\+?(\/[a-d]\d)?)$/i, (_, p, code) => `${p} ${code.toUpperCase()}`);
}

// "A1- Terça Feira - 1650" -> "A1" se esse nível existir.
function guessLevel(name, levels) {
  const start = name.split(/[\s-]/)[0].toUpperCase();
  return levels.find((l) => l.code?.toUpperCase() === start)?.code || null;
}
