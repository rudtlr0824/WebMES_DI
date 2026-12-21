import dayjs from "dayjs";
import {
  emptyOrderInfoValues,
  mapMstItemToRow,
  mapSubItemToValues,
  mapValuesToWriteBody,
} from "../../purchase-order-registration/model/map";
import type { DetailsTableItem } from "../../purchase-order-registration/model/types";
import type {
  PurOrdMstSubItem,
  PurOrdMstWriteBody,
} from "../../purchase-order-registration/api";
import type {
  PurMrpOrdMstListItem,
  PurOrdCoMtrlItem,
  PurOrdMtrlItem,
} from "../api";
import type {
  MrpMasterRow,
  MrpOrderValues,
  RequirementRow,
  SupplierRow,
} from "./types";

const toText = (v?: string | number | null): string =>
  v === null || v === undefined ? "" : String(v);

const toNum = (v?: string | number | null): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const toDateStr = (v?: string | null): string =>
  v ? String(v).slice(0, 10) : "";

/** 빈 문자열은 null 로 — 서버가 "값 없음" 으로 받도록 */
const orNull = (v: string): string | null => (v.trim() ? v.trim() : null);

export const mapMrpMstItemToRow = (
  item: PurMrpOrdMstListItem,
): MrpMasterRow => {
  const row = mapMstItemToRow(item);
  return {
    ...row,
    // 거래처 목록에 없는 매입처(`XXXXXX`)는 이름이 null 로 온다 — 빈 칸 대신 코드
    purchaser: row.purchaser || row.purchaserCode,
    slRlseNo: toText(item.sl_rlse_no),
    item,
  };
};

export const emptyMrpOrderValues = (): MrpOrderValues => ({
  ...emptyOrderInfoValues(),
  majorClass: "",
  minorClass: "",
});

/**
 * 새 발주 — 발주일자는 오늘. 시안에 통화 · 납기일 칸이 없어 비워 보낸다
 * (통화는 서버가 KRW 로 넣는다)
 */
export const newMrpOrderValues = (purchaserCode: string): MrpOrderValues => ({
  ...emptyMrpOrderValues(),
  purchaserCode,
  orderDate: dayjs().format("YYYY-MM-DD"),
});

export const mapSubItemToMrpValues = (
  item: PurOrdMstSubItem,
): MrpOrderValues => ({
  ...mapSubItemToValues(item),
  majorClass: toText(item.pur_n1st_cd),
  minorClass: toText(item.pur_n2nd_cd),
});

/** 상세(`mst/sub`)를 받지 못한 발주 — 목록이 준 값으로 채운다 */
export const mapListItemToMrpValues = (
  item: PurMrpOrdMstListItem,
): MrpOrderValues => ({
  ...emptyMrpOrderValues(),
  orderNumber: toText(item.pur_ord_no),
  purchaserCode: toText(item.pur_co_cd),
  orderDate: toDateStr(item.pur_dt),
  dueDate: toDateStr(item.pur_due_dt),
  orderName: toText(item.pur_nm),
  contractName: toText(item.pur_ctrt_nm),
  paymentTerms: toText(item.py_gv_cndtn),
  note: toText(item.pur_rmk),
  currencyCode: toText(item.currCd),
  majorClass: toText(item.pur_n1st_cd),
  minorClass: toText(item.pur_n2nd_cd),
});

export const mapMrpValuesToWriteBody = (
  values: MrpOrderValues,
  areaCd: string,
): PurOrdMstWriteBody => ({
  ...mapValuesToWriteBody(values, areaCd),
  pur_n1st_cd: orNull(values.majorClass),
  pur_n2nd_cd: orNull(values.minorClass),
});

/**
 * 방금 등록한 발주 — 목록을 다시 받기 전에 고른 행으로 쓴다. 상세(`mst/sub`)를
 * 못 받는 매입처면 폼이 이 값으로 채워진다
 */
export const mapMrpValuesToListItem = (
  values: MrpOrderValues,
  purOrdNo: string,
  slRlseNo: string,
): PurMrpOrdMstListItem => ({
  pur_ord_no: purOrdNo,
  pur_co_cd: values.purchaserCode,
  sl_rlse_no: slRlseNo,
  pur_dt: values.orderDate,
  pur_due_dt: values.dueDate,
  pur_nm: values.orderName,
  pur_ctrt_nm: values.contractName,
  py_gv_cndtn: values.paymentTerms,
  pur_rmk: values.note,
  pur_n1st_cd: values.majorClass,
  pur_n2nd_cd: values.minorClass,
  currCd: values.currencyCode,
});

/** 수정 API 만 받는 칸에 값이 있는지 — 새 발주는 등록 뒤 수정으로 한 번 더 보낸다 */
export const hasUpdateOnlyValues = (values: MrpOrderValues): boolean =>
  [
    values.orderName,
    values.contractName,
    values.paymentTerms,
    values.majorClass,
    values.minorClass,
  ].some((v) => v.trim() !== "");

export const mapCoMtrlItemToRow = (
  item: PurOrdCoMtrlItem,
  index: number,
): SupplierRow => ({
  id: toText(item.co_no) || `row-${index}`,
  code: toText(item.co_no),
  name: toText(item.co_nm),
});

export const mapMtrlItemToRow = (
  item: PurOrdMtrlItem,
  index: number,
): RequirementRow => ({
  id: toText(item.itm_cd) || `row-${index}`,
  productNumber: toText(item.itm_cd),
  productName: toText(item.itm_nm),
  standard: toText(item.itm_sz_nm),
  unitPrice: toNum(item.co_ut_prc),
  totalQty: toNum(item.req_qty),
  orderedQty: toNum(item.rel_qty),
  netQty: toNum(item.inp_qty),
});

/**
 * 소요량 한 줄 → 발주 목록의 새 행 (노션 [1506]: 발주수량 = 순소요량,
 * 금액 = 수량 × 단가, 납기예정일 = 오늘). 단위는 소요량 응답에 없어 저장 뒤
 * 발주 목록을 다시 받을 때 채워진다
 */
export const toOrderLine = (
  row: RequirementRow,
  dueDate: string,
): DetailsTableItem => ({
  turn: "",
  purOrdSeq: 0,
  productNumber: row.productNumber,
  productName: row.productName,
  standard: row.standard,
  orderQuantity: row.netQty,
  unit: "",
  unitPrice: row.unitPrice,
  amount: row.netQty * row.unitPrice,
  itemDeliveryDate: dueDate,
  itemRemarks: "",
});
