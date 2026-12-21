import type {
  IgsDetailListItem,
  IgsHistoryItem,
  IgsMastListItem,
} from "../api";
import type { OrderInfoRow, OrdersListRow, SalesHistoryRow } from "./types";

const toDateStr = (v?: string | null): string =>
  v ? String(v).slice(0, 10) : "";

const toText = (v?: string | number | null): string =>
  v === null || v === undefined ? "" : String(v);

const toNum = (v?: string | number | null): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const mapMastItemToRow = (item: IgsMastListItem): OrdersListRow => ({
  id: item.slRlseNo,
  orderNumber: toText(item.slRlseNo),
  correspondentCd: toText(item.slCoCd),
  correspondent: toText(item.coNm),
  orderDate: toDateStr(item.slRlseDt),
  deliveryDate: toDateStr(item.dueFxDt),
});

export const mapDetailItemToRow = (
  item: IgsDetailListItem,
  index: number,
): OrderInfoRow => {
  const seq = toNum(item.slRlseSeq);
  return {
    _localId: `${item.slRlseNo}::${item.slRlseSeq}`,
    slRlseNo: toText(item.slRlseNo),
    slRlseSeq: seq,
    turn: toText(seq || index + 1),
    productNumber: toText(item.itmCd),
    productName: toText(item.itmNm),
    standard: toText(item.itmSzNm),
    unit: toText(item.uomNm),
    // 서버가 `0E-13` 같은 지수 표기 문자열을 주기도 해 숫자로 바꿔 담는다
    orderQuantity: toNum(item.slItmQty),
    remainingAmount: toNum(item.rmnQty),
    // 출고수량은 사용자가 채운다 — 기본 0
    deliveryQuantity: 0,
    unitPrice: toNum(item.slItmPrcVal),
    note: toText(item.slItmRmk),
  };
};

/** 값이 없으면 빈 칸 — 0 으로 바꾸면 "없음" 과 "0" 이 구분되지 않는다 */
const toNumOrNull = (v?: string | number | null): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export const mapHistoryItemToRow = (
  item: IgsHistoryItem,
  index: number,
): SalesHistoryRow => ({
  id: `${item.insrlNo}::${item.insrlSeq}`,
  insrlNo: toText(item.insrlNo),
  insrlSeq: toText(item.insrlSeq),
  slOrdNo: toText(item.slOrdNo),
  slOrdSeq: toText(item.slOrdSeq),
  turn: item.rn ?? index + 1,
  correspondentCd: toText(item.coNo),
  correspondent: toText(item.coNm),
  orderNumber: toText(item.slRlseNo),
  orderDate: toDateStr(item.slRlseDt),
  deliveryDate: toDateStr(item.creDt),
  productNumber: toText(item.itmCd),
  productName: toText(item.itmNm),
  standard: toText(item.itmSzNm),
  unit: toText(item.uomNm),
  orderQuantity: toNumOrNull(item.slItmQty),
  deliveryQuantity: toNumOrNull(item.itmQty),
  remainingQuantity: toNumOrNull(item.rmnQty),
  unitPrice: toNumOrNull(item.slItmPrcVal),
  supplyPrice: toNumOrNull(item.itmPrc),
  surtax: toNumOrNull(item.slRtnItmTaxAmt),
  total: toNumOrNull(item.itmAmt),
  salesNumber: toText(item.slOrdNm),
  note: toText(item.slItmRmk),
});
