import type {
  LotStockDetailItem,
  LotStockListItem,
  LotStockMastItem,
} from "../api";
import { toDisplayDate } from "@/shared";
import type { ItemRow, LotInaudRow, LotRow } from "./types";

const toText = (v?: string | number | null): string =>
  v === null || v === undefined ? "" : String(v).trim();

/** 수량은 문자열로 오고 지수 표기(`"0E-13"`)도 섞인다 — `Number` 가 처리한다 */
const toNum = (v?: string | number | null): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const mapItem = (item: LotStockMastItem, index: number): ItemRow => ({
  id: toText(item.itmCd) || String(index),
  productNumber: toText(item.itmCd),
  productName: toText(item.itmNm),
  standard: toText(item.itmSzNm),
  stock: toNum(item.stkQty),
});

export const mapLot = (item: LotStockListItem, index: number): LotRow => ({
  id: toText(item.lotNo) || String(index),
  lotNo: toText(item.lotNo),
  inQuantity: toNum(item.inQty),
  outQuantity: toNum(item.outQty),
  stock: toNum(item.stkQty),
  inDate: toDisplayDate(item.inDt),
  note: toText(item.remark),
});

/**
 * 수불 한 줄. 응답에 키로 쓸 값이 없어 순번을 섞는다 — 같은 날 같은 거래처가
 * 여러 줄 올 수 있어 일자만으로는 겹친다.
 */
export const mapLotInaud = (
  item: LotStockDetailItem,
  index: number,
): LotInaudRow => ({
  id: [toText(item.inaudDt), index].join("::"),
  inaudDate: toDisplayDate(item.inaudDt),
  inQuantity: toNum(item.inQty),
  outQuantity: toNum(item.outQty),
  stockQuantity: toNum(item.stkQty),
  customer: toText(item.coNm),
});
