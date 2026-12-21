import { Workbook } from "exceljs";
import saveAs from "file-saver";
import dayjs from "dayjs";
import type { AgentTable } from "../model/types";

const isTableLine = (line: string) => line.trim().startsWith("|");
const isDivider = (line: string) => /^\s*\|?\s*:?-{3,}/.test(line);

const splitCells = (line: string) =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());

/** 마크다운 표들을 행 배열로 꺼낸다 — 구분선(|---|) 줄은 뺀다 */
const extractTables = (markdown: string) => {
  const tables: string[][][] = [];
  let current: string[][] | null = null;
  for (const line of markdown.split("\n")) {
    if (isTableLine(line)) {
      if (!current) {
        current = [];
        tables.push(current);
      }
      if (!isDivider(line)) current.push(splitCells(line));
    } else {
      current = null;
    }
  }
  return tables.filter((t) => t.length > 0);
};

/** 표가 없는 답변은 글을 줄마다 한 칸에 — 굵게(**)·글머리(- ) 표시는 지운다 */
const textLines = (markdown: string) =>
  markdown
    .split("\n")
    .map((line) =>
      line
        .replace(/\*\*/g, "")
        .replace(/^\s*[-*]\s+/, "")
        .trim(),
    )
    .filter(Boolean)
    .map((line) => [line]);

/** 조회 결과 표 → 시트 행 (숫자는 숫자로 남겨 엑셀에서 계산할 수 있게) */
const dataRows = (table: AgentTable): unknown[][] => [
  table.columns,
  ...table.rows.map((row) =>
    table.columns.map((_, index) => {
      const value = row[index];
      if (value === null || value === undefined) return "";
      return typeof value === "object" ? JSON.stringify(value) : value;
    }),
  ),
];

/**
 * 답변의 `엑셀 생성` (시안 7204:74120) — 표를 시트마다 하나씩 내려받는다.
 * 에이전트가 준 조회 결과(`dataTables`)가 있으면 그 값을, 없으면 답변 안의 마크다운 표를 쓰고,
 * 표가 없으면 답변 글을 한 시트에 담는다.
 */
export const exportAnswerToExcel = async (
  markdown: string,
  dataTables: AgentTable[] = [],
) => {
  const workbook = new Workbook();
  const tables: unknown[][][] = dataTables.length
    ? dataTables.map(dataRows)
    : extractTables(markdown);
  const sheets = tables.length ? tables : [textLines(markdown)];

  sheets.forEach((rows, index) => {
    const sheet = workbook.addWorksheet(
      sheets.length > 1 ? `표${index + 1}` : "답변",
    );
    rows.forEach((row) => sheet.addRow(row));
    if (tables.length) {
      sheet.getRow(1).font = { bold: true };
      sheet.columns.forEach((column) => {
        column.width = 16;
      });
    } else {
      sheet.getColumn(1).width = 100;
    }
  });

  const buffer = await workbook.xlsx.writeBuffer();
  saveAs(
    new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    `agent-answer-${dayjs().format("YYYYMMDD-HHmm")}.xlsx`,
  );
};
