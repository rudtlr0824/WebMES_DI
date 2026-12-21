import type { MtrlCalcDtlListItem, MtrlCalcMstListItem } from "../api";
import type { MaterialRequirementRow, OrderListRow } from "./types";

const toText = (v?: string | number): string =>
  v === null || v === undefined ? "" : String(v);

const toNum = (v?: string | number): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/** 행 키 — 소요량 계산은 수주번호 + 순번 단위라 둘을 묶어 쓴다 */
export const orderRowId = (slRlseNo: string, slRlseSeq: number): string =>
  `${slRlseNo}::${slRlseSeq}`;

export const mapMstItemToRow = (
  item: MtrlCalcMstListItem,
  index: number,
): OrderListRow => ({
  id: orderRowId(toText(item.sl_rlse_no), item.sl_rlse_seq ?? index),
  turn: item.sl_rlse_seq ?? index + 1,
  orderNumber: toText(item.sl_rlse_no),
  orderRecipient: toText(item.co_nm),
  productNumber: toText(item.sl_itm_cd),
  productName: toText(item.itm_nm),
  standard: toText(item.itm_sz_nm),
  quantity: toNum(item.sl_itm_qty),
});

export const mapDtlItemToRow = (
  item: MtrlCalcDtlListItem,
  index: number,
): MaterialRequirementRow => ({
  id: `${toText(item.co_no)}::${toText(item.itm_cd)}::${index}`,
  purchaserName: toText(item.co_nm),
  productNumber: toText(item.itm_cd),
  productName: toText(item.itm_nm),
  standard: toText(item.itm_sz_nm),
  unitPrice: toNum(item.co_ut_prc),
  totalAmount: toNum(item.req_qty),
  purchaseOrderQuantity: toNum(item.rel_qty),
  // `재고` 는 응답에 없다. 남는 필드는 rep_qty(대체수량) 뿐인데 재고와 다른 값이라
  // 임의로 붙이지 않고 비워 둔다 — 필드가 추가되면 여기만 고치면 된다.
  inventory: null,
  netRequirement: toNum(item.inp_qty),
});
