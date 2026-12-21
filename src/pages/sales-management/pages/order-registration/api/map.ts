import type { MasterListRowItem, OrderRegistryItem } from "../model/types";
import type { SlDtlListItem, SlMstListItem } from "./types";

const toText = (v: unknown): string => String(v ?? "").trim();

/** `2026-10-07 15:58:20.937` → `2026-10-07 15:58:20` (밀리초는 보이지 않는다) */
const toDateTime = (v: unknown): string =>
  toText(v).replace("T", " ").replace(/\.\d+$/, "");

function normalizeDate(v: unknown): string {
  const raw = toText(v);
  if (!raw) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  if (/^\d{8}$/.test(raw))
    return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
  return raw;
}

function toQty(v: unknown): number | null {
  if (v == null || v === "") return null;
  if (typeof v === "number" && !Number.isNaN(v)) return v;
  const n = Number(String(v).replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

export function mapSlMstItemToRow(
  item: SlMstListItem,
  index: number,
): MasterListRowItem {
  return {
    id: index + 1,
    slRlseNo: toText(item.sl_rlse_no),
    coCd: toText(item.sl_co_cd ?? item.co_cd),
    correspondent: toText(item.sl_co_nm ?? item.co_nm),
    orderNumber: toText(item.sl_rlse_no),
    orderReceiptDate: normalizeDate(item.sl_rlse_dt),
    dueDate: normalizeDate(item.due_dt),
    // 사업장 콤보(A-001)의 값 — 이름이 아니라 코드를 둔다
    workplace: toText(item.sl_area_cd ?? item.area_cd),
    address: toText(item.hdqtr_addr ?? item.addr),
    phoneNumber: toText(item.hdqtr_phn_no ?? item.tel_no),
    email: toText(item.hdqtr_fax_no ?? item.email),
    amount: toQty(item.tot_amt),
    note: toText(item.sl_rmk ?? item.rmk),
    creDt: toDateTime(item.cre_dt),
    updDt: toDateTime(item.upd_dt),
  };
}

export function mapSlDtlItemToRow(
  item: SlDtlListItem,
  index: number,
): OrderRegistryItem {
  return {
    turn: toText(item.rn ?? index + 1),
    slRlseSeq: item.sl_rlse_seq ?? index + 1,
    productNumber: toText(item.sl_itm_cd ?? item.itm_cd),
    productName: toText(item.itm_nm),
    standard: toText(item.itm_sz_nm),
    unit: toText(item.uom_nm),
    quantity: toQty(item.sl_itm_qty) ?? 0,
    unitPrice: toQty(item.sl_itm_prc_val ?? item.unit_prc) ?? 0,
    amount: toQty(item.sl_itm_amt) ?? 0,
    itemExpireDate: normalizeDate(item.inReqDt ?? item.due_dt),
    note: toText(item.sl_itm_rmk ?? item.itm_rmk),
  };
}
