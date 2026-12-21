export type ProdOrderMstListParams = {
  fm_dt: string;
  to_dt: string;
};

/** `GET /man/prod/order/mst/list` — qator (수주 물품) */
export type ProdOrderMstListItem = {
  rn?: number;
  sl_rlse_no?: string;
  sl_rlse_seq?: number;
  sl_rlse_dt?: string;
  due_dt?: string;
  due_fx_dt?: string | null;
  sl_co_cd?: string;
  /** 거래처명 — `co_nm` yoki `sl_co_nm` */
  co_nm?: string | null;
  sl_co_nm?: string | null;
  itm_cd?: string;
  itm_nm?: string;
  itm_sz_nm?: string | null;
  /** 수주 품목 수량 */
  sl_itm_qty?: number | null;
  chnl_cd?: string;
  lot_div_seq?: number | null;
  n1st_itm_grp_nm?: string | null;
  mtrl_nm_nm?: string | null;
  itm_qty?: number | null;
  uom_nm?: string | null;
  /** 비고 — `sl_itm_rmk` / spec `ITM_RMK` */
  sl_itm_rmk?: string | null;
};

export type ProdOrderMstListResponse = {
  items?: ProdOrderMstListItem[];
  count?: number;
};

/** `GET /man/prod/order/dtl/list` — query */
export type ProdOrderDtlListParams = {
  sl_rlse_no: string;
  sl_rlse_seq: number;
  chnl_cd?: string;
};

/** `GET /man/prod/order/dtl/list` — qator (camelCase taxminiy) */
export type ProdOrderDtlListItem = {
  rn?: number;
  lot_div_no?: string;
  lot_div_seq?: number | null;
  prod_pln_dt?: string;
  make_end_dt?: string;
  itm_cd?: string;
  itm_nm?: string;
  itm_sz_nm?: string;
  wrk_man_cd?: string;
  wrk_man_nm?: string;
  /** 주야간 D/N — 2026-10-09 배포부터 camelCase (예전 dy_ngt_flg/dy_ngt_nm) */
  dyNgtFlg?: string | null;
  dyNgtNm?: string | null;
  lot_div_qty?: number | null;
  uom_nm?: string;
  mm_rmk?: string;
  chnl_cd?: string;
};

/** `POST /man/prod/order/dtl/create` — request body */
export type ProdOrderDtlCreateBody = {
  sl_rlse_no: string;
  sl_rlse_seq: number;
  itm_cd: string;
  prod_pln_dt: string;
  make_end_dt: string;
  lot_div_qty: number;
  mm_rmk?: string;
  wrk_man_cd?: string;
  /** D 주간 / N 야간 — 비우면 서버가 D */
  dyNgtFlg?: string;
};

/**
 * `PUT /man/prod/order/dtl/update` — 저장된 작업지시 수정 (백엔드 D2, 2026-10-09).
 * `itm_cd` 는 라우팅 보호 때문에 기존 품목 그대로 보내야 한다
 */
export type ProdOrderDtlUpdateBody = {
  lot_div_no: string;
  lot_div_seq: number;
  itm_cd: string;
  prod_pln_dt: string;
  make_end_dt: string;
  lot_div_qty: number;
  wrk_man_cd: string;
  mm_rmk?: string;
  dyNgtFlg?: string;
};

/** `DELETE /man/prod/order/dtl/delete` — 저장된 작업지시 삭제 (백엔드 D2) */
export type ProdOrderDtlDeleteBody = {
  lot_div_no: string;
  lot_div_seq: number;
};
