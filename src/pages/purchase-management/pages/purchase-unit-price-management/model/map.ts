import type { PurPrcMtrlDtlListItem, PurPrcMtrlMstListItem } from "../api";
import type { UnitPriceHistoryRow, UnitPriceMasterRow } from "./types";

const toText = (v?: string | number): string =>
  v === null || v === undefined ? "" : String(v);

const toDateStr = (v?: string): string => (v ? String(v).slice(0, 10) : "");

const toNum = (v?: string | number): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/** 읽기는 0/1, 쓰기는 Y/N 이라 화면에서는 boolean 으로 다룬다 */
const toFlag = (v?: string | number): boolean =>
  v === 1 || v === "1" || v === "Y" || v === "y";

export const toWriteFlag = (value: boolean): string => (value ? "Y" : "N");

export const mapMstItemToRow = (
  item: PurPrcMtrlMstListItem,
  index: number,
): UnitPriceMasterRow => ({
  id: toText(item.itm_cd) || String(index),
  turn: item.rn ?? index + 1,
  category: toText(item.itm_grp_clss_nm),
  firstGroup: toText(item.n1st_itm_grp_nm),
  secondGroup: toText(item.n2nd_itm_grp_nm),
  productNumber: toText(item.itm_cd),
  productName: toText(item.itm_nm),
  standard: toText(item.itm_sz_nm),
  purchaser: toText(item.co_nm),
  applyDate: toDateStr(item.cng_aply_dt),
  unit: toText(item.uom_nm),
  unitPrice: toNum(item.co_ut_prc),
  currency: toText(item.curr_nm || item.curr_cd),
  updatedAt: toDateStr(item.upd_dt),
});

export const mapDtlItemToRow = (
  item: PurPrcMtrlDtlListItem,
  index: number,
): UnitPriceHistoryRow => ({
  id: [
    toText(item.co_no),
    toText(item.cng_aply_dt),
    toText(item.itm_bztp_flg),
    index,
  ].join("::"),
  turn: item.rn ?? index + 1,
  customerCode: toText(item.co_no),
  customer: toText(item.co_nm),
  customerItemCode: toText(item.co_itm_cd),
  customerItemName: toText(item.co_itm_nm),
  applyDate: toDateStr(item.cng_aply_dt),
  unitPrice: toNum(item.co_ut_prc),
  currency: toText(item.curr_nm || item.curr_cd),
  currencyCode: toText(item.curr_cd),
  isMainCustomer: toFlag(item.mn_co_flg),
  isCurrentPrice: toFlag(item.crnt_prc_flg),
  changeNote: toText(item.cng_his_desc),
  businessType: toText(item.itm_bztp_flg),
});
