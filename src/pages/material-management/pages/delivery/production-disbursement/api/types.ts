/**
 * `GET /man/prod-call/list` — 조회단의 작업지시 목록 (정우현, 응답만 snake_case 다).
 * LOT 분할순번은 주지 않는다 — `WORK_ORDER_SEQ` 참고
 */
export type WorkOrderItem = {
  /** LOT 분할번호(작업지시번호) — 상단/하단 조회 키 */
  lot_div_no?: string | null;
  /** 수주번호 */
  prod_ord_no?: string | null;
  prod_pln_dt?: string | null;
  itm_cd?: string | null;
  itm_nm?: string | null;
  itm_sz_nm?: string | null;
  lot_div_qty?: number | null;
};

export type WorkOrderListResponse = {
  items?: WorkOrderItem[];
  count?: number;
};

/** `GET /inaud/igf/list/{lot_div_no}` — 상단: 작업지시별 생산불출 내역 */
export type IgfListItem = {
  insrlNo: string;
  insrlSeq: string;
  locCd?: string | null;
  locNm?: string | null;
  itmCd?: string | null;
  itmNm?: string | null;
  itmSzNm?: string | null;
  /** 생산불출 수량 */
  outQty?: string | null;
  ordNo?: string | null;
  ordSeq?: string | null;
  /** 생산불출 품목 비고 */
  purItmRmk?: string | null;
  rn?: number;
  /** 생산불출 등록일자 */
  inaudDt?: string | null;
};

/** `GET /inaud/mrp/list` — 하단: 작업지시별 BOM 소요량 */
export type MrpListItem = {
  itmCd: string;
  itmNm?: string | null;
  itmSzNm?: string | null;
  /** BOM 기준 필요수량 */
  reqQty?: string | null;
  /** 현재까지 생산불출된 수량 */
  outQty?: string | null;
  /** 잔여 필요수량 */
  rmnQty?: string | null;
  n1stItmGrpNm?: string | null;
  mtrlNmNm?: string | null;
  /** 현재 재고수량 */
  itmQty?: string | null;
};

/** `POST /inaud/igf` — 생산불출 추가 */
export type IgfInsertBody = {
  areaCd: string;
  inaudDt: string;
  locCd: string;
  itmCd: string;
  inaudQty: number;
  ordNo: string;
  ordSeq: number;
  lotDivNo: string;
  inaudRmk?: string | null;
  rqstEmpeId?: string | null;
  coNo?: string | null;
  impItmPrc?: number;
  impItmAmt?: number;
  routCd?: string | null;
  altrItmCd?: string | null;
  lotNo?: string | null;
  inspNo?: string | null;
};

/** `PUT /inaud/igf/{insrl_no}/{insrl_seq}` — 필드 이름이 추가와 다르다 */
export type IgfUpdateBody = {
  insrlNo: string;
  insrlSeq: string;
  inaudDt?: string;
  itmCd?: string;
  inaudQty?: number;
  locCd?: string;
  inaudRmk?: string | null;
};
