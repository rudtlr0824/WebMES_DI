/** `GET /pur/ord/mst/list` */
export type PurOrdMstListParams = {
  fm_dt: string;
  to_dt: string;
  /** 지역코드 — 다른 화면과 동일하게 본사(001) */
  area_cd: string;
  /** 매입처코드 (선택) — 조회단 `매입처` (검수3 #74) */
  co_cd?: string;
};

export type PurOrdMstListItem = {
  chnl_cd?: string;
  area_cd?: string;
  pur_dt?: string;
  pur_due_dt?: string;
  /** 매입처코드 — 상세 목록 조회에 함께 보내야 한다 */
  pur_co_cd?: string;
  /** 매입처 — 화면의 `매입처` */
  co_nm?: string;
  hdqtr_phn_no?: string;
  hdqtr_fax_no?: string;
  /** 발주번호 — 상세 목록 조회 키 */
  pur_ord_no: string;
  upd_usr_id?: string;
  upd_usr_nm?: string;
  sl_rlse_no?: string;
  sl_pj_cd?: string;
  pur_rmk?: string;
  pur_nm?: string;
  pur_ctrt_nm?: string;
  py_gv_cndtn?: string;
  pur_n1st_cd?: string;
  pur_n2nd_cd?: string;
  pur_doc_file_nm?: string;
  /** 통화코드 (S-007) — 2026-10-09 백엔드 추가 (F1) */
  currCd?: string;
};

/** `GET /pur/ord/mst/sub/{pur_ord_no}` — 상세 정보 폼이 쓰는 발주 마스터 한 건 */
export type PurOrdMstSubItem = {
  chnl_cd?: string;
  pur_ord_no?: string;
  /** 매입처코드 */
  pur_co_cd?: string;
  co_nm?: string;
  /** 매입처 연락처 */
  hdqtr_phn_no?: string;
  area_cd?: string;
  area_nm?: string;
  /** 발주일자 */
  pur_dt?: string;
  /** 납기일 */
  pur_due_dt?: string;
  pur_itm_cd?: string;
  pur_itm_nm?: string;
  /** 마감여부 — 마감은 별도 화면(매입정산마감)에서 처리한다 */
  pur_clz_flg?: string;
  pur_rmk?: string;
  pur_nm?: string;
  pur_ctrt_nm?: string;
  /** 지급조건 */
  py_gv_cndtn?: string;
  pur_n1st_cd?: string;
  pur_n1st_nm?: string;
  pur_n2nd_cd?: string;
  pur_n2nd_nm?: string;
  pur_doc_file_nm?: string;
  pur_doc_file?: string;
  cre_usr_id?: string;
  cre_usr_nm?: string;
  cre_dt?: string;
  upd_usr_id?: string;
  upd_dt?: string;
  /** 통화코드 (S-007) — 2026-10-09 백엔드 추가 (F1) */
  currCd?: string;
};

/**
 * `POST /pur/ord/mst/insert` / `PUT /pur/ord/mst/{pur_ord_no}`
 * 필수는 area_cd·pur_co_cd·pur_dt. insert 만 받는 값(pur_wk_cd, sl_rlse_no)과
 * update 만 받는 값(발주명·계약명·지급조건 등)이 달라 합집합으로 두고
 * 서비스에서 각 요청에 맞게 추린다.
 */
export type PurOrdMstWriteBody = {
  area_cd: string;
  pur_co_cd: string;
  pur_dt: string;
  pur_itm_cd?: string | null;
  pur_due_dt?: string | null;
  pur_rmk?: string | null;
  pur_nm?: string | null;
  pur_ctrt_nm?: string | null;
  py_gv_cndtn?: string | null;
  /** 발주 1차 · 2차 코드 — 수정 API 만 받는다 ([1506] 대분류 · 중분류) */
  pur_n1st_cd?: string | null;
  pur_n2nd_cd?: string | null;
  /** 첨부파일 내용 · 이름 — 수정 API 만 받는다 */
  pur_doc_file?: string | null;
  pur_doc_file_nm?: string | null;
  /** 통화코드 (S-007) — insert·update 모두 받는다 (F1) */
  currCd?: string | null;
  /** 연계 수주번호 — insert 만 받는다 ([1506] MRP발주등록) */
  sl_rlse_no?: string | null;
};

/** 쓰기 응답 — 실패도 HTTP 200 + rtn_cd/rtn_msg 로 온다 */
export type PurOrdWriteResult = {
  rtn_cd: string;
  rtn_msg: string;
  /** insert 응답에만 있다 — 서버가 발번한 발주번호 */
  pur_ord_no?: string | null;
};

/** `GET /cd/co-call` — 매입처 콤보 */
export type CoCallItem = {
  coNo?: string;
  coNm?: string;
};

/**
 * `GET /pur/ord/dtl/{pur_ord_no}` — 2026-08-26 배포로 `pur_co_cd` 가
 * 선택으로 바뀌었다. 지금 호출은 늘 값을 넣어 보내므로 그대로 둔다.
 */
export type PurOrdDtlListParams = {
  pur_ord_no: string;
  pur_co_cd: string;
};

/** `POST /pur/ord/dtl/insert` */
export type PurOrdDtlInsertBody = {
  pur_ord_no: string;
  itm_cd: string;
  /** 매입단가 */
  co_ut_prc?: number | null;
  /** 발주수량 */
  pur_qty?: number | null;
  /** 발주금액 */
  pur_amt?: number | null;
  pur_itm_rmk?: string | null;
  due_dt?: string | null;
  /** 연계 수주번호 — insert 만 받는다 ([1506] MRP발주등록) */
  sl_ord_no?: string | null;
};

/** `PUT /pur/ord/dtl/{pur_ord_no}/{pur_ord_seq}` — 발주번호·순번은 경로로 간다 */
export type PurOrdDtlUpdateBody = Omit<
  PurOrdDtlInsertBody,
  "pur_ord_no" | "sl_ord_no"
>;

export type PurOrdDtlListItem = {
  /** 순번 */
  rn?: number;
  itm_cd?: string;
  itm_nm?: string;
  itm_sz_nm?: string;
  /** 발주수량 */
  pur_qty?: number | string;
  curr_cd?: string;
  /** 매입단가 — 화면의 `단가` */
  co_ut_prc?: number | string;
  /** 발주금액 — 화면의 `금액` */
  pur_amt?: number | string;
  /** 납기일 — 화면의 `품목납기일` */
  due_dt?: string;
  /** 품목비고 */
  pur_itm_rmk?: string;
  cre_usr_id?: string;
  usr_n1st_nm?: string;
  phn_no?: string;
  clz_flg?: string;
  pur_ord_no?: string;
  pur_ord_seq?: number;
  chnl_cd?: string;
  /** 단위명 */
  uom_nm?: string;
  n1st_itm_grp_cd?: string;
};
