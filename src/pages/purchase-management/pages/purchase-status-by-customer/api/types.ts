/** `GET /pur/co/status/list` — 조회 기간은 년월(YYYYMM) 단위다 */
export type PurCoStatusListParams = {
  /** 조회 시작년월 (YYYYMM) */
  fm_dt: string;
  /** 조회 종료년월 (YYYYMM) */
  to_dt: string;
};

export type PurCoStatusListItem = {
  /** 거래처번호(매입처코드) */
  co_no?: string;
  /** 거래처명 — 화면의 `거래처` */
  co_nm?: string;
  itm_cd?: string;
  itm_nm?: string;
  /** 품목규격명 — 화면의 `규격` */
  itm_sz_nm?: string;
  /** 입고검수일자 — 화면의 `입고일자` */
  inaud_dt?: string;
  inaud_qty?: number | string;
  /** 입고검수단가 — 화면의 `입고단가` */
  inaud_prc?: number | string;
  /** 입고검수금액 — 화면의 `입고금액` */
  inaud_amt?: number | string;
};

/** `GET /cd/co-call` — 필터의 `거래처` 콤보 (유진선 2026-08-19) */
export type CoCallItem = {
  coNo?: string;
  coNm?: string;
};
