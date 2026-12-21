// ─── Master (수주 등록 마스터) ─────────────────────────────────────────────

export type SlMstListParams = {
  fm_dt: string;
  to_dt: string;
  area_cd?: string;
};

export type SlMstListItem = {
  rn?: number;
  sl_rlse_no?: string;
  sl_rlse_dt?: string;
  due_dt?: string | null;
  area_cd?: string;
  wkp_nm?: string | null;
  sl_area_cd?: string | null;
  sl_area_nm?: string | null;
  co_cd?: string | null;
  co_nm?: string | null;
  sl_co_cd?: string | null;
  sl_co_nm?: string | null;
  addr?: string | null;
  hdqtr_addr?: string | null;
  tel_no?: string | null;
  hdqtr_phn_no?: string | null;
  hdqtr_fax_no?: string | null;
  email?: string | null;
  /** 수주 합계 금액 — 상세 sl_itm_amt 합계, JSON 문자열로 온다 (`"11749380.000"`, 2026-10-15 배포) */
  tot_amt?: number | string | null;
  wrt_man_nm?: string | null;
  rmk?: string | null;
  sl_rmk?: string | null;
  /** 등록·수정 시각 — `2026-10-07 15:58:20.937` */
  cre_dt?: string | null;
  upd_dt?: string | null;
};

export type SlMstInsertBody = {
  sl_area_cd: string;
  sl_rlse_dt: string;
  sl_co_cd: string;
  due_dt: string;
  sl_trsp_cd?: string;
  sl_trsp_veh_cd?: string;
  sl_rmk?: string;
  sl_doc_file_nm?: string;
  sl_doc_file?: string;
  sl_ctrt_nm?: string;
  sl_pur_nm?: string;
  sl_n1st_cd?: string;
  sl_n2nd_cd?: string;
  sl_clss_cd?: string;
  due_fx_dt?: string;
};

export type SlMstUpdateBody = Partial<SlMstInsertBody>;

export type SlMstInsertResponse = {
  rtn_cd?: string;
  rtn_msg?: string;
  sl_rlse_no?: string;
};

// ─── Detail (수주등록 물품 내역) ───────────────────────────────────────────

export type SlDtlListItem = {
  rn?: number;
  sl_rlse_no?: string;
  sl_rlse_seq?: number;
  sl_itm_cd?: string | null;
  itm_cd?: string | null;
  itm_nm?: string | null;
  itm_sz_nm?: string | null;
  uom_nm?: string | null;
  sl_itm_qty?: number | null;
  sl_itm_prc_val?: number | null;
  unit_prc?: number | null;
  sl_itm_amt?: number | null;
  /** 품목납기일 — 백엔드 B1 (2026-10-08) 로 상세 응답에 추가됐다 */
  inReqDt?: string | null;
  due_dt?: string | null;
  itm_rmk?: string | null;
  /** 저장 때 쓰는 필드명 그대로 돌아온다 (`itm_rmk` 는 오지 않음) */
  sl_itm_rmk?: string | null;
};

export type SlDtlInsertBody = {
  sl_rlse_no: string;
  /** 신규 순번은 서버가 매긴다 (백엔드 A1) — 등록 때는 보내지 않는다 */
  sl_rlse_seq?: number;
  sl_itm_cd?: string;
  in_req_dt?: string;
  sl_itm_prc_val?: number;
  sl_itm_qty?: number;
  sl_itm_amt?: number;
  sl_itm_rmk?: string;
};

/** `POST /sal/sl/dtl/insert` — 서버가 매긴 새 순번을 돌려준다 (백엔드 A1) */
export type SlDtlInsertResponse = {
  rtnCd?: string;
  rtnMsg?: string;
  data?: { slRlseSeq?: number } | null;
};

export type SlDtlUpdateBody = Partial<Omit<SlDtlInsertBody, "sl_rlse_no">>;

// ─── Company list (GET /cd/co-call) ──────────────────────────────────────

export type CoCallItem = {
  coNo?: string;
  coNm?: string;
};

export type CoCallResponse = {
  rtnCd?: string;
  rtnMsg?: string;
  data?: CoCallItem[];
};

// ─── Item catalog (GET /cd/item?itmGrpClssCd=) ───────────────────────

export type CdItemLookupItem = {
  itmCd?: string;
  itmNm?: string;
  itmSzNm?: string;
  uomNm?: string;
  /** 분류명 — 품번 콤보의 `분류` 컬럼 (검수3 #70) */
  itmGrpClssNm?: string;
};
