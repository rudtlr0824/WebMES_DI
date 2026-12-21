import type { InaudDtlListItem, InaudMastListItem } from "@/entities/inaud";
import type { CustomerListRow, ItemManagementRow } from "./types";

/** 응답의 날짜는 ISO 로 올 수 있어 화면에서는 YYYY-MM-DD 만 쓴다 */
const toDateStr = (v?: string): string => (v ? String(v).slice(0, 10) : "");

const toText = (v?: string | number): string =>
  v === null || v === undefined ? "" : String(v);

const toNum = (v?: string | number): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const mapMastItemToRow = (item: InaudMastListItem): CustomerListRow => ({
  id: item.insrlNo,
  deliveryDate: toDateStr(item.inaudDt),
  shipmentNumber: toText(item.insrlNo),
  correspondentCd: toText(item.coCd),
  correspondent: toText(item.coNm),
  author: toText(item.rqstEmpeNm),
  deliveryRemarks: toText(item.inaudRmk),
});

export const mapDtlItemToRow = (
  item: InaudDtlListItem,
  index: number,
): ItemManagementRow => {
  const insrlSeq = Number(item.insrlSeq ?? 0);
  return {
    _localId: `srv::${insrlSeq || index}`,
    insrlSeq,
    turn: toText(item.rn ?? insrlSeq ?? index + 1),
    deliveryDate: toDateStr(item.inaudDt),
    acceptenceCd: toText(item.inaudCd),
    acceptenceType: toText(item.inaudNm),
    warehouseCd: toText(item.locCd),
    warehouse: toText(item.locNm),
    productNumber: toText(item.itmCd),
    productName: toText(item.itmNm),
    standard: toText(item.itmSzNm),
    unit: toText(item.uomNm),
    quantity: toNum(item.inaudQty),
    shipmentItemNote: toText(item.inaudRmk),
  };
};
