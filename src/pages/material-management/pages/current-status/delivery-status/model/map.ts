import type { OutHistoryItem } from "../api";
import type { DeliveryStatusRow } from "./types";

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

export const mapOutHistoryToRow = (
  item: OutHistoryItem,
  index: number,
): DeliveryStatusRow => ({
  // 응답에 고유 키가 없어 출고번호+순번으로 만든다
  id: `${toText(item.insrlNo)}::${item.rn ?? index}`,
  turn: toText(item.rn ?? index + 1),
  correspondent: toText(item.coNm),
  storage: toText(item.prodLocNm),
  acceptenceType: toText(item.inaudNm),
  deliveryDate: toDateStr(item.inaudDt),
  shipmentNumber: toText(item.insrlNo),
  productNumber: toText(item.itmCd),
  productName: toText(item.itmNm),
  standard: toText(item.itmSzNm),
  quantity: toNumOrNull(item.inaudQty),
  unit: toText(item.uomNm),
  deliveryNote: toText(item.inaudRmk),
});
