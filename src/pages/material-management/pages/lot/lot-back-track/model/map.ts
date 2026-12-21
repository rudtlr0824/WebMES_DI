import type {
  LotBackTrackItem,
  LotBackTrackLotListItem,
  LotBackTrackUseListItem,
} from "../api";
import { toDisplayDate } from "@/shared";
import type { HeldLotRow, ItemRow, UsedLotRow } from "./types";

const toText = (v?: string | number | null): string =>
  v === null || v === undefined ? "" : String(v).trim();

/**
 * 수량은 전부 문자열로 온다. 현재고현황에서 `"0E-13"` 같은 지수 표기도 섞여 왔는데
 * `Number` 가 그대로 처리한다.
 */
const toNum = (v?: string | number | null): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const mapItem = (item: LotBackTrackItem, index: number): ItemRow => ({
  id: toText(item.itmCd) || String(index),
  productNumber: toText(item.itmCd),
  productName: toText(item.itmNm),
  standard: toText(item.itmSzNm),
});

export const mapHeldLot = (
  item: LotBackTrackLotListItem,
  index: number,
): HeldLotRow => ({
  id: toText(item.lotNo) || String(index),
  lotNo: toText(item.lotNo),
  inQuantity: toNum(item.inQty),
  outQuantity: toNum(item.outQty),
  stock: toNum(item.stkQty),
  inDate: toDisplayDate(item.inDt),
});

/**
 * 응답에 키로 쓸 만한 값이 없다. 같은 수주·작업지시가 여러 줄 올 수 있어
 * 번호만으로는 겹치므로 순번을 붙인다 (수불 목록에서 쓴 방법과 같다).
 */
export const mapUsedLot = (
  item: LotBackTrackUseListItem,
  index: number,
): UsedLotRow => ({
  id: [toText(item.slRlseNo), toText(item.lotDivNo), index].join("::"),
  customer: toText(item.coNm),
  orderNo: toText(item.slRlseNo),
  workOrderNo: toText(item.lotDivNo),
  productNumber: toText(item.itmCd),
  productName: toText(item.itmNm),
  standard: toText(item.itmSzNm),
  productionQuantity: toNum(item.inaudQty),
});
