import type { InaudTmpHistoryItem } from "../api/types";

/** 가입고 내역 한 줄 — [1600] 가입고 내역 팝업과 [1611] 가입고현황이 같은 필드를 쓴다 */
export type InaudTmpHistoryRow = {
  /** 그리드 키 — 가입고번호 + 순번 */
  id: string;
  turn: string;
  /** 가입고일자 */
  subscriptionDate: string;
  /** 가입고번호 (표시용) */
  stockNumber: string;
  correspondent: string;
  productNumber: string;
  productName: string;
  standard: string;
  unit: string;
  orderQuantity: number;
  /** 가입고수량 */
  subscriptionQuantity: number;
  remainingQuantity: number;
  unitPrice: number;
  amount: number;
  /** 창고 */
  storage: string;
  /** 발주번호/순번 */
  seqNumber: string;
  note: string;
  /** 거래처 콤보로 거르는 값 */
  customer: string;
  /** 삭제 키 — 화면에는 나오지 않는다 */
  receiptNumber: string;
  receiptSeq: string;
};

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

export const mapInaudTmpHistoryItem = (
  item: InaudTmpHistoryItem,
  index: number,
): InaudTmpHistoryRow => {
  const no = toText(item.inaudTmpNo);
  const seq = toText(item.inaudTmpSeq);
  return {
    id: `${no}::${seq}::${index}`,
    turn: toText(item.rn ?? index + 1),
    subscriptionDate: toDateStr(item.inaudDt),
    stockNumber: toText(item.inaudTmpNm) || no,
    correspondent: toText(item.coNm),
    productNumber: toText(item.itmCd),
    productName: toText(item.itmNm),
    standard: toText(item.itmSzNm),
    unit: toText(item.uomNm),
    orderQuantity: toNum(item.purQty),
    subscriptionQuantity: toNum(item.itmQty),
    remainingQuantity: toNum(item.rmnItmQty),
    unitPrice: toNum(item.impItmPrc),
    amount: toNum(item.impItmAmt),
    storage: toText(item.locNm),
    seqNumber: toText(item.purOrdNm),
    note: toText(item.itmRmk),
    customer: toText(item.coNm),
    receiptNumber: no,
    receiptSeq: seq,
  };
};
