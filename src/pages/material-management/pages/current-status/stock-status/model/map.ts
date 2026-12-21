import type { InHistoryItem } from "../api";
import type { StockStatusRow } from "./types";

const toDateStr = (v?: string | null): string =>
  v ? String(v).slice(0, 10) : "";

const toText = (v?: string | number | null): string =>
  v === null || v === undefined ? "" : String(v);

/** 값이 없으면 빈 칸 — 0 으로 바꾸면 "없음" 과 "0" 이 구분되지 않는다 */
const toNumOrNull = (v?: string | number | null): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export const mapInHistoryToRow = (
  item: InHistoryItem,
  index: number,
): StockStatusRow => ({
  // 응답에 고유 키가 없어 입고번호+순번으로 만든다
  id: `${toText(item.insrlNo)}::${item.rn ?? index}`,
  turn: toText(item.rn ?? index + 1),
  correspondent: toText(item.coNm),
  storage: toText(item.prodLocNm),
  acceptenceType: toText(item.inaudNm),
  receiptDate: toDateStr(item.inaudDt),
  stockNumber: toText(item.insrlNo),
  // `분류` 는 응답의 품목군명(mtrlNmNm) 이다
  classification: toText(item.mtrlNmNm),
  firstGroup: toText(item.n1stItmGrpNm),
  secondGroup: toText(item.n2ndItmGrpNm),
  productNumber: toText(item.itmCd),
  productName: toText(item.itmNm),
  standard: toText(item.itmSzNm),
  quantity: toNumOrNull(item.inaudQty),
  unit: toText(item.uomNm),
  receivingRemarks: toText(item.inaudRmk),
});
