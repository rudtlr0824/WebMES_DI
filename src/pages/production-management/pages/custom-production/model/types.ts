export type OrderListItem = {
  id: string;
  /** `GET /man/prod/order/dtl/list` — `sl_rlse_no` */
  slRlseNo: string;
  /** `GET /man/prod/order/dtl/list` — `sl_rlse_seq` */
  slRlseSeq: number;
  /** ixtiyoriy query — API `chnl_cd` */
  chnlCd: string;
  turn: number;
  orderNumber: string;
  orderDate: string;
  deliveryDate: string;
  correspondent: string;
  productNumber: string;
  productName: string;
  standard: string;
  /** 수주수량 — API `sl_itm_qty` */
  slItmQty: number | null;
  unit: string;
  note: string;
  isNew?: boolean;
};

/** `GET /man/prod/order/dtl/list` — jadval qatori (작업지시등록) */
export type WorkOrderDtlGridRow = {
  id: string;
  lotDivNo: string;
  /** 수정·삭제 API 의 대상 키 (lot_div_no + lot_div_seq) */
  lotDivSeq: number | null;
  prodPlnDt: string;
  makeEndDt: string;
  itmCd: string;
  itmNm: string;
  itmSzNm: string;
  wrkManNm: string;
  wrkManCd: string;
  dyNgtNm: string;
  dyNgtFlg: string;
  lotDivQty: number | null;
  uomNm: string;
  mmRmk: string;
  /** true = locally added, not yet saved to API */
  isNew?: boolean;
};
