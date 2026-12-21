import type {
  RguDetailListItem,
  RguHistoryItem,
  RguMastListItem,
} from "../api";
import type { OrderInfoRow, PurchasersListRow, RguHistoryRow } from "./types";

const toDateStr = (v?: string | null): string =>
  v ? String(v).slice(0, 10) : "";

const toText = (v?: string | number | null): string =>
  v === null || v === undefined ? "" : String(v);

/**
 * 수량·금액은 `12.0000000000` 이나 `0E-10` 같은 십진 문자열로 온다 —
 * 그대로 두면 화면에 그 문자열이 그대로 찍힌다.
 */
const toNum = (v?: string | number | null): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const mapMastItemToRow = (item: RguMastListItem): PurchasersListRow => ({
  id: toText(item.coNo),
  purchaserCode: toText(item.coNo),
  purchaserName: toText(item.coNm),
});

export const mapDetailItemToRow = (
  item: RguDetailListItem,
  index: number,
): OrderInfoRow => ({
  id: `${toText(item.inaudTmpNo)}::${toText(item.inaudTmpSeq)}::${index}`,
  turn: toText(item.rn ?? index + 1),
  orderDate: toDateStr(item.purDt),
  orderNumber: toText(item.purOrdNm),
  productNumber: toText(item.itmCd),
  productName: toText(item.itmNm),
  standard: toText(item.itmSzNm),
  subscriptionQuantity: toNum(item.itmQty),
  remainingAmount: toNum(item.purRmnQty),
  unit: toText(item.uomNm),
  unitPrice: toNum(item.coUtPrc),
  amount: toNum(item.purAmt),
  subscriptionNumber: toText(item.inaudTmpNm),
  note: toText(item.itmRmk),
  // 정입고수량은 잔량으로 시작한다 (2026-10-05 확인)
  quantityReceived: toNum(item.purRmnQty),
  purOrdNo: toText(item.purOrdNo),
  purOrdSeq: toText(item.purOrdSeq),
  inaudTmpNo: toText(item.inaudTmpNo),
  inaudTmpSeq: toText(item.inaudTmpSeq),
});

export const mapHistoryItemToRow = (
  item: RguHistoryItem,
  index: number,
): RguHistoryRow => ({
  id: `${toText(item.insrlNo)}::${toText(item.insrlSeq)}`,
  turn: toText(item.rn ?? index + 1),
  receiptDate: toDateStr(item.creDt),
  stockNumber: toText(item.insrlNm),
  companyName: toText(item.coNm),
  productNumber: toText(item.itmCd),
  productName: toText(item.itmNm),
  standard: toText(item.itmSzNm),
  orderQuantity: toNum(item.purQty),
  subscriptionQuantity: toNum(item.itmQty),
  stockQuantity: toNum(item.inaudQty),
  remainingQuantity: toNum(item.purRmnQty),
  unit: toText(item.uomNm),
  unitPrice: toNum(item.inaudPrc),
  amount: toNum(item.inaudAmt),
  orderSeqNum: toText(item.purOrdNm),
  note: toText(item.inaudRmk),
  insrlNo: toText(item.insrlNo),
  insrlSeq: toText(item.insrlSeq),
  ordNo: toText(item.ordNo),
  ordSeq: toText(item.ordSeq),
});
