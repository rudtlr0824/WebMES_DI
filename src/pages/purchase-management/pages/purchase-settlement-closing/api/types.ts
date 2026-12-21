/**
 * 마감 자료 조회 여부 — `Y`(마감분) / `N`(미마감분).
 * 두 값은 같은 매입처를 서로 다른 금액으로 돌려주므로(마감분·미마감분)
 * `전체` 로 합칠 수 없다. 조회 조건으로 하나를 골라 보낸다.
 */
export type PurCalClzFlag = "Y" | "N";

/**
 * `GET /pur/cal/clz/mst/list` — 매입처별 정산 현황(마스터).
 * 2026-08-26 배포(정우현)로 파라미터가 바뀌었다 —
 * `area_cd`/`area_nm`/`co_no`/`co_tp_cd` 가 빠지고 `co_cd`(선택),
 * `clz_flg`(필수) 가 생겼다.
 */
export type PurCalClzMstListParams = {
  /** 정산년월 — `YYYYMM` (필수) */
  fm_dt: string;
  /** 거래처코드 (선택) */
  co_cd?: string;
  /** 마감자료 조회 여부 (필수) */
  clz_flg: PurCalClzFlag;
};

export type PurCalClzMstListItem = {
  /** 거래처코드 — 상세 조회 키 */
  co_cd?: string | null;
  /** 거래처명 */
  co_nm?: string | null;
  /** 전월 금액 */
  bef_amt?: number | null;
  /** 당월 금액 */
  curr_amt?: number | null;
};

/**
 * `GET /pur/cal/clz/dtl/{co_no}` — 매입처 한 곳의 정산 내역(디테일).
 * 2026-08-26 배포로 `clz_flg` 가 필수로 추가되었다.
 */
export type PurCalClzDtlListParams = {
  /** 거래처코드(매입처코드) */
  co_no: string;
  /** 정산년월 — `YYYYMM` */
  fm_dt: string;
  /** 마감자료 조회 여부 (필수) */
  clz_flg: PurCalClzFlag;
};

export type PurCalClzDtlListItem = {
  /** 입고검수번호 / 순번 — 마감 대상을 지목하는 키 */
  insrl_no?: string | null;
  insrl_seq?: number | null;
  itm_cd?: string | null;
  itm_nm?: string | null;
  /** 품목규격명 — 예전 응답에는 없어 비워 두던 값이다 */
  itm_sz_nm?: string | null;
  /** 입고검수금액 */
  inaud_amt?: number | null;
  /** 검수비고 */
  inaud_rmk?: string | null;
  /** 마감여부 — `Y`/`N` */
  clz_flg?: string | null;
  /** 마감일자 */
  clz_dt?: string | null;
};

/**
 * `POST /pur/cal/clz/close` — 2026-08-26 배포로 (지역+년월+매입처) 단위가 아니라
 * 입고검수 상세를 골라 마감/마감취소하는 형태가 되었다. `clz_flg` 가 `Y` 면 마감,
 * `N` 이면 마감취소다 (취소 시 `fm_dt` 는 생략 가능).
 */
export type PurCalClzCloseItem = {
  insrl_no: string;
  insrl_seq: number;
};

export type PurCalClzCloseBody = {
  /** 정산년월 — `YYYYMM` (마감취소 시 생략 가능) */
  fm_dt?: string;
  /** 마감여부 — `Y` 마감 / `N` 마감취소 */
  clz_flg: "Y" | "N";
  /** 마감할 입고검수 상세 목록 */
  items: PurCalClzCloseItem[];
};

/** `DELETE /pur/cal/clz/cancel` — 마감 취소. 키 여섯 개가 모두 필수 쿼리 */
export type PurCalClzCancelParams = {
  /** 정산년월 — `YYYYMM` */
  pur_clz_yrmon: string;
  co_no: string;
  area_cd: string;
  itm_cd: string;
  /** 정산조정코드 */
  sl_adj_cd: string;
  /** 입출고검수일자 */
  inaud_dt: string;
};

/** 쓰기 응답 — 실패도 HTTP 200 + rtn_cd/rtn_msg 로 온다 (성공 코드는 `OK`) */
export type PurCalClzWriteResult = {
  rtn_cd: string;
  rtn_msg: string;
};
