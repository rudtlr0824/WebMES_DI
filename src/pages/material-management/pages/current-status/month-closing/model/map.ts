import type { MonthClosingListItem } from "../api";
import type { ClosingRow } from "./types";

const toText = (v?: string | number | null): string =>
  v === null || v === undefined ? "" : String(v).trim();

/** 수량은 문자열로 온다 (`"150.00"`, 지수 표기도 섞인다) */
const toNum = (v?: string | number | null): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const mapClosingRow = (
  item: MonthClosingListItem,
  index: number,
): ClosingRow => ({
  id: toText(item.itmCd) || String(index),
  category: toText(item.itmGrpClssNm),
  productNumber: toText(item.itmCd),
  productName: toText(item.itmNm),
  standard: toText(item.itmSzNm),
  carriedOver: toNum(item.befQty),
  inQuantity: toNum(item.inQty),
  outQuantity: toNum(item.outQty),
  closingStock: toNum(item.stkQty),
});
