import type { PurCalClzDtlListItem, PurCalClzMstListItem } from "../api";
import type { SettlementDetailRow, SettlementMasterRow } from "./types";

const toText = (v?: string | number | null): string =>
  v === null || v === undefined ? "" : String(v);

const toDateStr = (v?: string | null): string =>
  v ? String(v).slice(0, 10) : "";

const toNum = (v?: string | number | null): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const mapMstItemToRow = (
  item: PurCalClzMstListItem,
  index: number,
): SettlementMasterRow => ({
  id: toText(item.co_cd) || String(index),
  customerCode: toText(item.co_cd),
  customer: toText(item.co_nm),
  carriedAmount: toNum(item.bef_amt),
  currentAmount: toNum(item.curr_amt),
});

export const mapDtlItemToRow = (
  item: PurCalClzDtlListItem,
  index: number,
): SettlementDetailRow => ({
  // 마감/마감취소가 입고검수번호+순번으로 한 줄을 지목한다
  id: `${toText(item.insrl_no)}::${toText(item.insrl_seq)}::${index}`,
  receiptNumber: toText(item.insrl_no),
  receiptSeq: Number(item.insrl_seq ?? 0),
  productNumber: toText(item.itm_cd),
  productName: toText(item.itm_nm),
  standard: toText(item.itm_sz_nm),
  amount: toNum(item.inaud_amt),
  note: toText(item.inaud_rmk),
  isClosed: toText(item.clz_flg).toUpperCase() === "Y",
  closedDate: toDateStr(item.clz_dt),
});

/** 디테일 한 줄 → 마감/마감취소 본문의 항목 */
export const toCloseItem = (row: SettlementDetailRow) => ({
  insrl_no: row.receiptNumber,
  insrl_seq: row.receiptSeq,
});
