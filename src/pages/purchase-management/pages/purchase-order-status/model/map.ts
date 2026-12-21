import type { PurOrdResultListItem } from "../api";
import type { PurchaseOrderRow } from "./types";

const toDateStr = (v?: string): string => (v ? String(v).slice(0, 10) : "");

const toText = (v?: string | number): string =>
  v === null || v === undefined ? "" : String(v);

const toNum = (v?: string | number): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const mapResultItemToRow = (
  item: PurOrdResultListItem,
  index: number,
): PurchaseOrderRow => ({
  id: `${item.pur_ord_no ?? ""}::${item.pur_ord_seq ?? index}`,
  purchaseOrderNumber: toText(item.pur_ord_no),
  orderDate: toDateStr(item.pur_dt),
  dueDate: toDateStr(item.pur_due_dt),
  category: toText(item.itm_grp_clss_nm),
  correspondent: toText(item.co_nm),
  productNumber: toText(item.itm_cd),
  productName: toText(item.itm_nm),
  standard: toText(item.itm_sz_nm),
  unit: toText(item.uom_nm),
  orderQuantity: toNum(item.pur_qty),
  remainingQuantity: toNum(item.pur_rmn_qty),
  currency: toText(item.curr_nm),
  unitPrice: toNum(item.co_ut_prc),
  supplyPrice: toNum(item.sply_amt),
  surtax: toNum(item.vat_amt),
  amount: toNum(item.pur_amt),
  itemNote: toText(item.pur_itm_rmk),
  closed: toText(item.pur_clz_flg),
});
