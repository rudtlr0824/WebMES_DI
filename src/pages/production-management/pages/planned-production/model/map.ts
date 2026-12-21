import type { ProdPlnListItem } from "../api";
import type { PlannedOrderRow } from "./types";

const toText = (v?: string | number | null): string =>
  v === null || v === undefined ? "" : String(v);

export const toPlannedOrderRow = (item: ProdPlnListItem): PlannedOrderRow => ({
  _localId: `${item.lot_div_no}::${item.lot_div_seq}`,
  isNew: false,
  lotDivNo: item.lot_div_no,
  lotDivSeq: item.lot_div_seq ?? null,
  // 지시일자 — 비어 있으면 작업예정일 (등록할 때 보내는 날짜)
  prodPlnDt: toText(item.prod_pln_dt || item.wrk_expt_dt).slice(0, 10),
  itmCd: toText(item.itm_cd),
  itmNm: toText(item.itm_nm),
  itmSzNm: toText(item.itm_sz_nm),
  lotDivQty: item.lot_div_qty ?? null,
  uomNm: toText(item.uom_nm),
  wrkManCd: toText(item.wrk_man_cd),
  mmRmk: toText(item.mm_rmk),
});

/** 날짜 편집기는 문자열을 돌려주지만, 혹시 Date 가 오면 YYYY-MM-DD 로 맞춘다 */
export const toYmd = (value: unknown): string => {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
  }
  return toText(value as string | null | undefined).slice(0, 10);
};
