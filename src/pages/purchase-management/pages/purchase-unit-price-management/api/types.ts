/** `GET /pur/prc/mtrl/mst/list` — 품목별 매입단가 목록(마스터) */
export type PurPrcMtrlMstListParams = {
  /** 품목그룹분류코드 (선택) — 미지정 시 전체 */
  itm_grp_clss_cd?: string;
};

export type PurPrcMtrlMstListItem = {
  /** 순번 */
  rn?: number;
  itm_grp_clss_cd?: string;
  /** 품목그룹분류명 — 화면의 `분류` */
  itm_grp_clss_nm?: string;
  n1st_itm_grp_nm?: string;
  n2nd_itm_grp_nm?: string;
  itm_cd?: string;
  itm_nm?: string;
  itm_sz_nm?: string;
  /** 매입처명 */
  co_nm?: string;
  /** 단가적용일자 */
  cng_aply_dt?: string;
  uom_cd?: string;
  uom_nm?: string;
  /** 매입단가 */
  co_ut_prc?: number | string;
  curr_cd?: string;
  curr_nm?: string;
  upd_dt?: string;
  chnl_cd?: string;
};

/** `GET /pur/prc/mtrl/dtl/{itm_cd}` — 품목 한 건의 단가 이력(디테일) */
export type PurPrcMtrlDtlListParams = {
  itm_cd: string;
  /** 거래처 품목코드 (선택) */
  co_itm_cd?: string;
  /** 거래처번호 (선택) */
  co_no?: string;
  /** 단가적용일자 (선택) — 빈 문자열은 422 라 보내지 않는다 */
  cng_aply_dt?: string;
  /** 품목업태구분 (선택) */
  itm_bztp_flg?: string;
  /** 최신 단가만 조회 (선택) */
  only_latest?: boolean;
};

export type PurPrcMtrlDtlListItem = {
  /** 순번 — 품목/거래처/업태 그룹 안에서 최신순 */
  rn?: number;
  co_no?: string;
  co_nm?: string;
  cng_aply_dt?: string;
  co_ut_prc?: number | string;
  curr_cd?: string;
  curr_nm?: string;
  /** 주거래처여부 (0/1) */
  mn_co_flg?: number | string;
  /** 현재단가여부 (0/1) */
  crnt_prc_flg?: number | string;
  /** 변경이력설명 */
  cng_his_desc?: string;
  co_itm_cd?: string;
  co_itm_nm?: string;
  itm_cd?: string;
  /** 품목업태구분 — 수정·삭제 경로에 들어간다 */
  itm_bztp_flg?: string;
  chnl_cd?: string;
};

/**
 * `POST /pur/prc/mtrl/dtl/insert`
 * 2026-08-26 배포로 본문에서 `co_itm_cd`·`co_itm_nm` 이 빠졌다
 * (읽기 응답에는 그대로 있다).
 */
export type PurPrcMtrlDtlInsertBody = {
  itm_cd: string;
  co_no: string;
  /** 단가적용일자 — `YYYY-MM-DD` */
  cng_aply_dt: string;
  co_ut_prc: number;
  itm_bztp_flg?: string | null;
  /** 주거래처여부 — 쓰기는 Y/N, 읽기는 0/1 로 온다 */
  mn_co_flg?: string | null;
  /** 현재단가여부 — 쓰기는 Y/N, 읽기는 0/1 로 온다 */
  crnt_prc_flg?: string | null;
  uom_cd?: string | null;
  lot_val?: number | null;
  curr_cd?: string | null;
  cng_his_desc?: string | null;
};

/**
 * `PUT /pur/prc/mtrl/dtl/{itm_cd}/{co_no}/{cng_aply_dt}/{itm_bztp_flg}`
 * (2026-08-26 배포로 경로에서 `co_itm_cd` 가 빠졌다)
 * 키 다섯 개가 모두 경로로 가고, 본문에는 바꿀 값만 담는다.
 */
export type PurPrcMtrlDtlKey = {
  itm_cd: string;
  co_no: string;
  cng_aply_dt: string;
  itm_bztp_flg: string;
};

/** 2026-08-26 배포로 본문에서 `co_itm_nm` 이 빠졌다 */
export type PurPrcMtrlDtlUpdateBody = {
  co_ut_prc?: number | null;
  mn_co_flg?: string | null;
  crnt_prc_flg?: string | null;
  uom_cd?: string | null;
  lot_val?: number | null;
  curr_cd?: string | null;
  cng_his_desc?: string | null;
};

/** `DELETE /pur/prc/mtrl/dtl/{itm_cd}/{itm_bztp_flg}` — 나머지 키는 쿼리로 */
/** 2026-08-26 배포로 `co_itm_cd` 쿼리가 빠졌다 */
export type PurPrcMtrlDtlDeleteParams = {
  itm_cd: string;
  itm_bztp_flg: string;
  co_no?: string;
  cng_aply_dt?: string;
};

/** 쓰기 응답 — 실패도 HTTP 200 + rtn_cd/rtn_msg 로 온다 (성공 코드는 `OK`) */
export type PurPrcWriteResult = {
  rtn_cd: string;
  rtn_msg: string;
};

/** `GET /cd/co-call` — 거래처 콤보 */
export type CoCallItem = {
  coNo?: string;
  coNm?: string;
};
