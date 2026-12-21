import type {
  TmpDetailListItem,
  TmpMastListItem,
} from "../api";
import type { OrderInfoRow, PurchasersListRow } from "./types";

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

export const mapMastItemToRow = (
  item: TmpMastListItem,
): PurchasersListRow => ({
  id: toText(item.coNo),
  purchaserCode: toText(item.coNo),
  purchaserName: toText(item.coNm),
});

export const mapDetailItemToRow = (
  item: TmpDetailListItem,
  index: number,
): OrderInfoRow => ({
  id: `${toText(item.purOrdNo)}::${toText(item.purOrdSeq)}::${index}`,
  turn: toText(item.rn ?? index + 1),
  orderDate: toDateStr(item.purDt),
  orderNumber: toText(item.purOrdNm),
  productNumber: toText(item.itmCd),
  productName: toText(item.itmNm),
  standard: toText(item.itmSzNm),
  unit: toText(item.uomNm),
  inpection: toText(item.inspFlg),
  orderQuantity: toNum(item.purQty),
  remainingAmount: toNum(item.purRmnQty),
  quantityReceived: toNum(item.purInQty),
  unitPrice: toNum(item.coUtPrc),
  amount: toNum(item.purAmt),
  note: toText(item.purItmRmk),
  purOrdNo: toText(item.purOrdNo),
  purOrdSeq: toText(item.purOrdSeq),
});
