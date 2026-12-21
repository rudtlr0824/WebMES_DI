import type { PurOrdMstListItem } from "../../purchase-order-registration/api";

/** `GET /pur/mrp/ord/mst/list` — 발주 마스터 정보 */
export type PurMrpOrdMstListParams = {
  fm_dt: string;
  to_dt: string;
  /** 지역코드 — 구매발주등록과 같은 본사(001) */
  area_cd: string;
  /** 수주번호 — 고르면 그 수주로 만든 발주만 온다 */
  sl_rlse_no?: string;
};

/** 항목은 `GET /pur/ord/mst/list` 와 같다 — `sl_rlse_no` 가 연계 수주번호 */
export type PurMrpOrdMstListItem = PurOrdMstListItem;

/** `GET /pur/ord/co/mtrl/{sl_rlse_no}` — 매입처 목록 (수주의 자재를 대는 매입처) */
export type PurOrdCoMtrlItem = {
  /** 거래처번호(매입처코드) */
  co_no?: string | null;
  /** 거래처명(매입처명) */
  co_nm?: string | null;
  chnl_cd?: string | null;
  sl_rlse_no?: string | null;
};

/** `GET /pur/ord/mtrl/{sl_rlse_no}/{co_no}` — 소요량 목록 */
export type PurOrdMtrlItem = {
  itm_cd?: string | null;
  itm_nm?: string | null;
  itm_sz_nm?: string | null;
  n1st_itm_grp_nm?: string | null;
  /** 차종명 */
  mtrl_nm_nm?: string | null;
  /** 매입단가 */
  co_ut_prc?: number | null;
  /** 소요수량 — 화면의 `총소요량` */
  req_qty?: number | null;
  /** 출고(발주)수량 — 화면의 `구매발주량` */
  rel_qty?: number | null;
  /** 대체수량 */
  rep_qty?: number | null;
  /** 투입(발주필요)수량 — 화면의 `순소요량` */
  inp_qty?: number | null;
};
