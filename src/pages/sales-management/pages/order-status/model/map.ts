import type { SlResultListItem } from "../api";
import type { OrderGridRow } from "./types";

const toText = (v: unknown): string => String(v ?? "").trim();

/** 숫자 문자열(`"1,250"`)도 숫자로 — 값이 없으면 빈 칸으로 둔다 */
function toNum(v: unknown): number | null {
  if (v == null || v === "") return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const n = Number(String(v).replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

/** `2026-10-01 00:00:00` · `20261001` → `2026-10-01` */
function toDate(v: unknown): string {
  const raw = toText(v);
  if (/^\d{8}$/.test(raw))
    return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
  return raw.slice(0, 10);
}

export const mapResultItemToRow = (
  item: SlResultListItem,
  index: number,
): OrderGridRow => ({
  // 응답에 순번이 없고 수주번호는 품목 수만큼 되풀이된다 — 목록 순서를 키로 쓴다
  id: index + 1,
  orderNumber: toText(item.sl_rlse_no),
  orderReceiptDate: toDate(item.sl_rlse_dt),
  dueDate: toDate(item.due_dt),
  correspondent: toText(item.co_nm),
  productNumber: toText(item.itm_cd),
  productName: toText(item.itm_nm),
  standard: toText(item.itm_sz_nm),
  unit: toText(item.uom_nm),
  quantity: toNum(item.sl_itm_qty),
  unitPrice: toNum(item.sl_itm_prc_val),
  supplyPrice: toNum(item.sl_itm_amt),
  surtax: toNum(item.sl_itm_tax_amt),
  total: toNum(item.sum_amt),
  note: toText(item.sl_itm_rmk),
});
