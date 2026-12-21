import type { IgfListItem, MrpListItem, WorkOrderItem } from "../api";
import type { DisbursementRow, RequirementRow } from "./types";

const toDateStr = (v?: string | null): string =>
  v ? String(v).slice(0, 10) : "";

const toText = (v?: string | number | null): string =>
  v === null || v === undefined ? "" : String(v);

const toNum = (v?: string | number | null): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/**
 * LOT 분할순번 — `/man/prod-call/list` 는 주지 않는다. 예전 `/man/per/prod/list` 는
 * 149 건 모두 1 이었고, 소요량(`/inaud/mrp/list`)도 순번 1 에서만 나온다 (2026-10-22 확인)
 */
export const WORK_ORDER_SEQ = 1;

/** 조회단 드롭다운의 `코드` 칸 — 작업지시번호 (순번은 늘 1 이라 붙이지 않는다) */
export const workOrderCode = (item: WorkOrderItem): string =>
  toText(item.lot_div_no);

/** 조회단 드롭다운의 `코드명` 칸 — 품명(없으면 규격) */
export const workOrderName = (item: WorkOrderItem): string =>
  toText(item.itm_nm) || toText(item.itm_sz_nm);

export const mapIgfItemToRow = (
  item: IgfListItem,
  index: number,
): DisbursementRow => ({
  _localId: `srv::${item.insrlNo}::${item.insrlSeq}`,
  insrlNo: toText(item.insrlNo),
  insrlSeq: toText(item.insrlSeq),
  turn: toText(item.rn ?? index + 1),
  deliveryDate: toDateStr(item.inaudDt),
  warehouseCd: toText(item.locCd),
  warehouse: toText(item.locNm),
  productNumber: toText(item.itmCd),
  productName: toText(item.itmNm),
  standard: toText(item.itmSzNm),
  quantityIssued: toNum(item.outQty),
  note: toText(item.purItmRmk),
});

/**
 * 수량은 `0E-8` 같은 십진 문자열로 오므로 그대로 두면 화면에 그 문자열이
 * 그대로 찍힌다 — 숫자로 바꾼다 (판매출고와 같은 처리).
 */
export const mapMrpItemToRow = (item: MrpListItem): RequirementRow => ({
  itmCd: toText(item.itmCd),
  productNumber: toText(item.itmCd),
  productName: toText(item.itmNm),
  standard: toText(item.itmSzNm),
  firstGroup: toText(item.n1stItmGrpNm),
  materialName: toText(item.mtrlNmNm),
  requiredQuantity: toNum(item.reqQty),
  stockQuantity: toNum(item.itmQty),
});
