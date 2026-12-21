import type { PurCoStatusListItem } from "../api";
import type { PurchaseStatusRow } from "./types";

const toDateStr = (v?: string): string => (v ? String(v).slice(0, 10) : "");

const toText = (v?: string | number): string =>
  v === null || v === undefined ? "" : String(v);

const toNum = (v?: string | number): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const mapStatusItemToRow = (
  item: PurCoStatusListItem,
  index: number,
): PurchaseStatusRow => ({
  id: `${item.co_no ?? ""}::${item.itm_cd ?? ""}::${item.inaud_dt ?? ""}::${index}`,
  customerCode: toText(item.co_no),
  customer: toText(item.co_nm),
  productNumber: toText(item.itm_cd),
  productName: toText(item.itm_nm),
  standard: toText(item.itm_sz_nm),
  receiptDate: toDateStr(item.inaud_dt),
  receiptQuantity: toNum(item.inaud_qty),
  unitPrice: toNum(item.inaud_prc),
  amount: toNum(item.inaud_amt),
});
