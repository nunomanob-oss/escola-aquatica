import { formatScore, studentAverage } from "./assessmentMeta";

// Gera um .xlsx da avaliação (abre diretamente no Google Sheets: Ficheiro > Importar,
// ou arrastando o ficheiro para a pasta do Drive e abrindo com o Google Sheets).
// O exceljs só é carregado quando o professor carrega no botão.
export async function downloadAssessmentXlsx(group, assessment) {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Escola Aquática";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(sheetName(assessment.title), {
    views: [{ state: "frozen", xSplit: 1, ySplit: 5 }],
  });
  const criteria = group.criteria;
  const hasScale = criteria.some((c) => c.type === "escala");
  const lastCol = 1 + criteria.length + (hasScale ? 1 : 0);

  // Cabeçalho com a turma e a avaliação.
  sheet.mergeCells(1, 1, 1, Math.max(lastCol, 2));
  sheet.getCell(1, 1).value = `${group.name} — ${assessment.title}`;
  sheet.getCell(1, 1).font = { bold: true, size: 14, color: { argb: "FF06243A" } };
  const info = [
    group.level_id ? `Nível: ${group.level_id}` : null,
    group.season ? `Época: ${group.season}` : null,
    assessment.date ? `Data: ${formatDate(assessment.date)}` : null,
  ].filter(Boolean);
  sheet.getCell(2, 1).value = info.join("   ·   ");
  sheet.getCell(2, 1).font = { color: { argb: "FF4B6B80" } };
  sheet.getCell(3, 1).value = "Escala: 1 = ainda não · 5 = domina";
  sheet.getCell(3, 1).font = { italic: true, size: 9, color: { argb: "FF4B6B80" } };

  // Linha de títulos.
  const header = sheet.getRow(5);
  header.values = ["Aluno", ...criteria.map((c) => c.label), ...(hasScale ? ["Média"] : [])];
  header.height = 36;
  header.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FF06243A" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFBAE6FD" } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = thinBorder;
  });
  sheet.getCell(5, 1).alignment = { vertical: "middle", horizontal: "left" };

  group.students.forEach((student, index) => {
    const row = assessment.scores?.[student.id] || {};
    const avg = studentAverage(criteria, row);
    const excelRow = sheet.getRow(6 + index);
    excelRow.values = [
      student.name,
      ...criteria.map((c) => (c.type === "escala" ? row[c.id] ?? null : formatScore(c.type, row[c.id]) || null)),
      ...(hasScale ? [avg === null ? null : Math.round(avg * 10) / 10] : []),
    ];
    excelRow.eachCell({ includeEmpty: true }, (cell, col) => {
      if (col > lastCol) return;
      cell.border = thinBorder;
      if (col > 1) cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      if (index % 2 === 1) cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF0F9FF" } };
    });
    criteria.forEach((c, i) => {
      if (c.type === "texto") excelRow.getCell(2 + i).alignment = { horizontal: "left", vertical: "middle", wrapText: true };
    });
  });

  sheet.getColumn(1).width = 28;
  criteria.forEach((c, i) => {
    sheet.getColumn(2 + i).width = c.type === "texto" ? 32 : Math.min(Math.max(c.label.length * 0.9, 12), 22);
  });
  if (hasScale) {
    sheet.getColumn(lastCol).width = 10;
    sheet.getColumn(lastCol).numFmt = "0.0";
  }

  if (assessment.notes) {
    const notesRow = 7 + group.students.length;
    sheet.getCell(notesRow, 1).value = "Observações";
    sheet.getCell(notesRow, 1).font = { bold: true };
    sheet.getCell(notesRow + 1, 1).value = assessment.notes;
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName(group, assessment);
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const thinBorder = {
  top: { style: "thin", color: { argb: "FFCBD5E1" } },
  left: { style: "thin", color: { argb: "FFCBD5E1" } },
  bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
  right: { style: "thin", color: { argb: "FFCBD5E1" } },
};

function formatDate(iso) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

// Nomes de folha no Excel: no máximo 31 caracteres e sem : \ / ? * [ ]
function sheetName(title) {
  return (title || "Avaliação").replace(/[:\\/?*[\]]/g, " ").slice(0, 31) || "Avaliação";
}

function fileName(group, assessment) {
  const clean = (s) =>
    (s || "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase();
  return `avaliacao-${clean(group.name)}-${clean(assessment.title)}${assessment.date ? `-${assessment.date}` : ""}.xlsx`;
}
