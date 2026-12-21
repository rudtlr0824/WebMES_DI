import type {
  PurOrdDtlListItem,
  PurOrdMstListItem,
  PurOrdMstSubItem,
  PurOrdMstWriteBody,
} from "../api";
import type {
  DetailsTableItem,
  MasterListItem,
  OrderInfoReadOnly,
  OrderInfoValues,
} from "./types";

const toDateStr = (v?: string): string => (v ? String(v).slice(0, 10) : "");

const toText = (v?: string | number): string =>
  v === null || v === undefined ? "" : String(v);

const toNum = (v?: string | number): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const mapMstItemToRow = (item: PurOrdMstListItem): MasterListItem => ({
  id: item.pur_ord_no,
  orderNumber: toText(item.pur_ord_no),
  purchaser: toText(item.co_nm),
  purchaserCode: toText(item.pur_co_cd),
});

export const emptyOrderInfoValues = (): OrderInfoValues => ({
  orderNumber: "",
  purchaserCode: "",
  orderDate: "",
  dueDate: "",
  itemCode: "",
  orderName: "",
  contractName: "",
  paymentTerms: "",
  note: "",
  currencyCode: "",
  pendingFile: null,
});

/** 신규 발주의 통화 — 시안 [1500] 의 기본값 */
export const DEFAULT_CURRENCY_CODE = "KRW";

/** 오늘 날짜 `YYYY-MM-DD` (로컬 기준) */
const todayStr = (): string => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** 신규 발주 — 발주일자·납기일은 오늘로 시작한다 (2-test) */
export const newOrderInfoValues = (): OrderInfoValues => ({
  ...emptyOrderInfoValues(),
  orderDate: todayStr(),
  dueDate: todayStr(),
  currencyCode: DEFAULT_CURRENCY_CODE,
});

export const emptyOrderInfoReadOnly = (): OrderInfoReadOnly => ({
  fileName: "",
  fileData: "",
});

export const mapSubItemToValues = (
  item: PurOrdMstSubItem,
): OrderInfoValues => ({
  orderNumber: toText(item.pur_ord_no),
  purchaserCode: toText(item.pur_co_cd),
  orderDate: toDateStr(item.pur_dt),
  dueDate: toDateStr(item.pur_due_dt),
  itemCode: toText(item.pur_itm_cd),
  orderName: toText(item.pur_nm),
  contractName: toText(item.pur_ctrt_nm),
  paymentTerms: toText(item.py_gv_cndtn),
  note: toText(item.pur_rmk),
  currencyCode: toText(item.currCd),
  pendingFile: null,
});

export const mapSubItemToReadOnly = (
  item: PurOrdMstSubItem,
): OrderInfoReadOnly => ({
  fileName: toText(item.pur_doc_file_nm),
  fileData: toText(item.pur_doc_file),
});

/** 빈 문자열은 보내지 않고 null 로 — 서버가 "값 없음" 으로 받도록 */
const orNull = (v: string): string | null => (v.trim() ? v.trim() : null);

export const mapValuesToWriteBody = (
  values: OrderInfoValues,
  areaCd: string,
): PurOrdMstWriteBody => ({
  area_cd: areaCd,
  pur_co_cd: values.purchaserCode,
  pur_dt: values.orderDate,
  pur_itm_cd: orNull(values.itemCode),
  pur_due_dt: orNull(values.dueDate),
  pur_rmk: orNull(values.note),
  pur_nm: orNull(values.orderName),
  pur_ctrt_nm: orNull(values.contractName),
  py_gv_cndtn: orNull(values.paymentTerms),
  currCd: orNull(values.currencyCode),
  // 첨부파일은 새로 골랐을 때만 보낸다 — 서버는 값이 있을 때만 바꾼다
  ...(values.pendingFile
    ? {
        pur_doc_file: values.pendingFile.data,
        pur_doc_file_nm: values.pendingFile.name,
      }
    : null),
});

/**
 * 등록 API(`POST /pur/ord/mst/insert`)가 받지 않는 값 — 첨부파일 · 발주명 · 계약명 ·
 * 지급조건. 하나라도 있으면 등록 직후 받은 발주번호로 한 번 더 수정한다
 * (MRP발주등록과 같은 방식, 검수3 #72)
 */
export const hasUpdateOnlyValues = (values: OrderInfoValues): boolean =>
  Boolean(values.pendingFile) ||
  [values.orderName, values.contractName, values.paymentTerms].some(
    (v) => v.trim() !== "",
  );

export const mapDtlItemToRow = (
  item: PurOrdDtlListItem,
  index: number,
): DetailsTableItem => ({
  turn: toText(item.rn ?? item.pur_ord_seq ?? index + 1),
  purOrdSeq: Number(item.pur_ord_seq ?? 0),
  productNumber: toText(item.itm_cd),
  productName: toText(item.itm_nm),
  standard: toText(item.itm_sz_nm),
  orderQuantity: toNum(item.pur_qty),
  unit: toText(item.uom_nm),
  unitPrice: toNum(item.co_ut_prc),
  amount: toNum(item.pur_amt),
  itemDeliveryDate: toDateStr(item.due_dt),
  itemRemarks: toText(item.pur_itm_rmk),
});
