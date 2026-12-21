import type { EquipmentCode } from "../model/types";
import type { CdEqListItem, EqWritePayload } from "./types";

function isValidYmd(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return false;
  return date.toISOString().slice(0, 10) === value;
}

function normalizeDate(v: string | undefined): string {
  if (!v) return "";
  const base = v.replaceAll("/", "-").trim();
  const ymd = base.length >= 10 ? base.slice(0, 10) : base;
  if (isValidYmd(ymd)) return ymd;
  // Backend may send YYYY-M (e.g. 2026-0, 2026-1, 2026-9).
  const ymSingleDigit = ymd.match(/^(\d{4})-(\d)$/);
  if (ymSingleDigit) {
    const normalizedMonth = ymSingleDigit[2] === "0" ? "01" : `0${ymSingleDigit[2]}`;
    const firstDay = `${ymSingleDigit[1]}-${normalizedMonth}-01`;
    return isValidYmd(firstDay) ? firstDay : "";
  }
  // Backend sends YYYY-MM occasionally; normalize to first day.
  if (/^\d{4}-\d{2}$/.test(ymd)) {
    const firstDay = `${ymd}-01`;
    return isValidYmd(firstDay) ? firstDay : "";
  }
  // YYYYMMDD (e.g. 20260125)
  if (/^\d{8}$/.test(base)) {
    const asYmd = `${base.slice(0, 4)}-${base.slice(4, 6)}-${base.slice(6, 8)}`;
    return isValidYmd(asYmd) ? asYmd : "";
  }
  // YYYYMM (e.g. 202601) -> first day
  if (/^\d{6}$/.test(base)) {
    const asYm = `${base.slice(0, 4)}-${base.slice(4, 6)}`;
    const firstDay = `${asYm}-01`;
    return isValidYmd(firstDay) ? firstDay : "";
  }
  // Last fallback: let Date parse permissive formats.
  const parsed = new Date(base);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return "";
}

function normalizeYearMonth(v: string | undefined): string {
  if (!v) return "";
  const raw = String(v).trim();
  if (!raw) return "";
  const digits = raw.replace(/\D/g, "");
  if (digits.length >= 6) {
    const y = digits.slice(0, 4);
    const m = digits.slice(4, 6);
    const mm = Number(m);
    if (mm >= 1 && mm <= 12) return `${y}${m}`;
  }
  const normalizedDate = normalizeDate(raw);
  if (!normalizedDate) return "";
  const [y, m] = normalizedDate.split("-");
  if (!y || !m) return "";
  return `${y}${m}`;
}

function normalizeDateInput(v: unknown): string {
  if (!v) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "string") return normalizeDate(v);
  return "";
}

function normalizeYearMonthInput(v: unknown): string {
  if (!v) return "";
  if (v instanceof Date) {
    const y = v.getFullYear();
    const m = String(v.getMonth() + 1).padStart(2, "0");
    return `${y}${m}`;
  }
  if (typeof v === "string") return normalizeYearMonth(v);
  return "";
}

function toNumber(v: unknown): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string") {
    const n = Number(v.replaceAll(",", "").trim());
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

export function mapApiItemToRow(item: CdEqListItem): EquipmentCode {
  const prodEqNo = item.prodEqNo ?? "";
  const normalizedInspDt = normalizeDate(item.inspDt);
  const normalizedPurYrmon =
    normalizeYearMonth(item.eqPurYrmon) ||
    normalizeYearMonth(item.inspDt);
  return {
    id: prodEqNo || `rn-${item.rn ?? 0}`,
    rn: item.rn ?? 0,
    eqMdlNm: item.eqMdlNm ?? "",
    eqImg: item.eqImg ?? "",
    eqSnorNo: item.eqSnorNo ?? "",
    eqSnorImg: item.eqSnorImg ?? item.eqImg ?? "",
    eqTpNm: item.eqTpNm ?? "",
    // This screen uses selected text as submitted eqTpCd.
    eqTpCd: item.eqTpCd ?? item.eqTpNm ?? "",
    prodEqNo,
    eqNm: item.eqNm ?? "",
    eqSzNm: item.eqSzNm ?? "",
    eqQty: item.eqQty ?? 0,
    eqMkrNm: item.eqMkrNm ?? "",
    eqPurAmt: item.eqPurAmt ?? 0,
    eqPurYrmon: normalizedPurYrmon,
    eqGrdCd: item.eqGrdCd ?? "",
    inspDt: normalizedInspDt,
    mnMtrCsmCtnt:
      item.mnMtrCsmCtnt !== undefined && item.mnMtrCsmCtnt !== null
        ? String(item.mnMtrCsmCtnt)
        : "",
    ballStarAreaCtnt: item.ballStarAreaCtnt ?? "",
    usgDesc: item.usgDesc ?? "",
    eqLocCd: item.eqLocCd ?? "",
    eqLocNm: item.eqLocNm ?? "",
    eqDesc: item.eqDesc ?? "",
    chnlCd: item.chnlCd ?? "",
  };
}

/** UI qatori → POST/PUT (basic-code.md); jadvaldagi 이미지 → `eqImg` (URL) */
export function rowToWritePayload(row: EquipmentCode): EqWritePayload {
  return {
    prodEqNo: String(row.prodEqNo ?? "").trim(),
    eqMdlNm: String(row.eqMdlNm ?? "").trim(),
    eqNm: String(row.eqNm ?? "").trim(),
    eqSzNm: String(row.eqSzNm ?? "").trim(),
    mnMtrCsmCtnt: String(row.mnMtrCsmCtnt ?? "").trim(),
    eqQty: toNumber(row.eqQty),
    eqMkrNm: String(row.eqMkrNm ?? "").trim(),
    eqPurAmt: toNumber(row.eqPurAmt),
    eqPurYrmon: normalizeYearMonthInput(row.eqPurYrmon),
    eqGrdCd: String(row.eqGrdCd ?? "").trim(),
    ballStarAreaCtnt: String(row.ballStarAreaCtnt ?? "").trim(),
    usgDesc: String(row.usgDesc ?? "").trim(),
    eqLocCd: String(row.eqLocCd ?? "").trim(),
    eqDesc: String(row.eqDesc ?? "").trim(),
    inspDt: normalizeDateInput(row.inspDt),
    eqImg: row.eqImg || row.eqSnorImg || "",
    eqTpCd: String(row.eqTpCd ?? row.eqTpNm ?? "").trim(),
  };
}
