import type { OrderListItem, WorkOrderDtlGridRow } from "../model/types";
import type { ProdOrderDtlListItem, ProdOrderMstListItem } from "./types";

const toText = (v: unknown): string => String(v ?? "").trim();

function normalizeDate(v: unknown): string {
  const raw = toText(v);
  if (!raw) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  if (/^\d{8}$/.test(raw)) return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
  return raw;
}

function toQty(v: unknown): number | null {
  if (v == null || v === "") return null;
  if (typeof v === "number" && !Number.isNaN(v)) return v;
  const n = Number(String(v).replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

export function mapProdOrderMstItemToRow(
  item: ProdOrderMstListItem,
  index: number,
): OrderListItem {
  const orderNumber = toText(item.sl_rlse_no);
  const releaseSeq = Number(item.sl_rlse_seq ?? 0);
  const seq = Number.isFinite(releaseSeq) ? releaseSeq : 0;
  return {
    id: `${orderNumber || "ROW"}::${seq}::${index}`,
    slRlseNo: orderNumber,
    slRlseSeq: seq,
    chnlCd: toText(item.chnl_cd),
    turn: Number(item.rn ?? index + 1),
    orderNumber,
    orderDate: normalizeDate(item.sl_rlse_dt),
    deliveryDate: normalizeDate(item.due_dt),
    correspondent: toText(item.sl_co_nm ?? item.co_nm),
    productNumber: toText(item.itm_cd),
    productName: toText(item.itm_nm),
    standard: toText(item.itm_sz_nm),
    slItmQty: toQty(item.sl_itm_qty),
    unit: toText(item.uom_nm),
    note: toText(item.sl_itm_rmk),
  };
}

export function mapProdOrderDtlItemToRow(
  item: ProdOrderDtlListItem,
  index: number,
): WorkOrderDtlGridRow {
  const lot = toText(item.lot_div_no);
  return {
    id: `${lot || "row"}::${index}`,
    lotDivNo: lot,
    lotDivSeq: toQty(item.lot_div_seq),
    prodPlnDt: normalizeDate(item.prod_pln_dt),
    makeEndDt: normalizeDate(item.make_end_dt),
    itmCd: toText(item.itm_cd),
    itmNm: toText(item.itm_nm),
    itmSzNm: toText(item.itm_sz_nm),
    wrkManNm: toText(item.wrk_man_nm),
    wrkManCd: toText(item.wrk_man_cd),
    dyNgtNm: toText(item.dyNgtNm),
    dyNgtFlg: toText(item.dyNgtFlg),
    lotDivQty: toQty(item.lot_div_qty),
    uomNm: toText(item.uom_nm),
    mmRmk: toText(item.mm_rmk),
  };
}
