import type {
  LotPreTrackItem,
  LotPreTrackLotListItem,
  LotPreTrackProductListItem,
} from "../api";
import { toDisplayDate } from "@/shared";
import type { LotRow, OrderRow, WorkOrderRow } from "./types";

const toText = (v?: string | number | null): string =>
  v === null || v === undefined ? "" : String(v).trim();

/** 수량은 문자열로 온다 (`"150.00"`) */
const toNum = (v?: string | number | null): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const mapOrder = (item: LotPreTrackItem, index: number): OrderRow => ({
  id: toText(item.slRlseNo) || String(index),
  orderNo: toText(item.slRlseNo),
  customer: toText(item.coNm),
});

/**
 * 작업지시 한 줄. 키는 작업지시번호다 — 같은 수주에 여러 작업지시가 오지만
 * `lotDivNo` 는 `S251022-0001001`, `...002` 처럼 줄마다 다르다.
 * (`ordSeq` 는 여러 줄이 1 로 같아 키가 되지 못한다.)
 */
export const mapWorkOrder = (
  item: LotPreTrackProductListItem,
  index: number,
): WorkOrderRow => ({
  id: toText(item.lotDivNo) || String(index),
  workOrderNo: toText(item.lotDivNo),
  turn: Number(item.lotDivSeq) || 0,
  itemCode: toText(item.itmCd),
  itemName: toText(item.itmNm),
  standard: toText(item.itmSzNm),
  quantity: toNum(item.lotDivQty),
  note: toText(item.lotDivRmk),
  ordNo: toText(item.ordNo),
  ordSeq: Number(item.ordSeq) || 0,
});

/** 사용 LOT 한 줄. 같은 LOT 이 여러 번 불출될 수 있어 순번을 섞는다 */
export const mapLot = (
  item: LotPreTrackLotListItem,
  index: number,
): LotRow => ({
  id: [toText(item.lotNo), index].join("::"),
  productNumber: toText(item.itmCd),
  productName: toText(item.itmNm),
  standard: toText(item.itmSzNm),
  outDate: toDisplayDate(item.inaudDt),
  lotNo: toText(item.lotNo),
  inDate: toDisplayDate(item.inDt),
  issuedQuantity: toNum(item.inaudQty),
});
