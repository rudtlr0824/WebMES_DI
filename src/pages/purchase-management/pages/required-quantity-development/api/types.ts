/** `GET /sal/sl/mst/list` — 필터의 `수주번호` 드롭다운을 채운다 */
export type SlMstListParams = {
  fm_dt: string;
  to_dt: string;
  /** 지역코드 — 다른 화면과 동일하게 본사(001) */
  area_cd: string;
};

export type SlMstListItem = {
  /** 수주(출고)번호 */
  sl_rlse_no?: string;
  /** 수주명 */
  sl_rlse_nm?: string;
  sl_rlse_dt?: string;
  /** 수주처코드 / 수주처명 */
  sl_co_cd?: string;
  sl_co_nm?: string;
  due_dt?: string;
  clz_flg?: string;
};

/** `GET /pur/mtrl/calc/mst/{sl_rlse_no}` — 수주 목록(마스터) */
export type MtrlCalcMstListItem = {
  sl_rlse_no?: string;
  /** 수주(출고)순번 — 화면의 `순번`, 소요량 계산 요청의 order_seq */
  sl_rlse_seq?: number;
  /** 거래처명 — 화면의 `수주처` */
  co_nm?: string;
  /** 품목코드 — 화면의 `품번`, 소요량 계산 요청의 gitnbr */
  sl_itm_cd?: string;
  itm_nm?: string;
  itm_sz_nm?: string;
  n1st_itm_grp_nm?: string;
  mtrl_nm_nm?: string;
  /** 수주수량 — 화면의 `수량`, 소요량 계산 요청의 gnqty */
  sl_itm_qty?: number | string;
  chnl_cd?: string;
};

/** `GET /pur/mtrl/calc/dtl/{sl_rlse_no}` — 자재 소요량 현황(디테일) */
export type MtrlCalcDtlListParams = {
  sl_rlse_no: string;
  /** 수주순번 목록 — 콤마 구분(예: `1,2,3`). 없으면 수주 전체 */
  a_sl_rlse_seq?: string;
};

export type MtrlCalcDtlListItem = {
  co_no?: string;
  /** 거래처명 — 화면의 `매입처명` */
  co_nm?: string;
  itm_cd?: string;
  itm_nm?: string;
  itm_sz_nm?: string;
  car_itm_nm?: string;
  n1st_itm_grp_nm?: string;
  mtrl_nm_nm?: string;
  /** 매입단가 — 화면의 `단가` */
  co_ut_prc?: number | string;
  /** 소요수량 — 화면의 `총소요량` */
  req_qty?: number | string;
  /** 출고(발주)수량 — 화면의 `구매발주량` */
  rel_qty?: number | string;
  /** 대체수량 */
  rep_qty?: number | string;
  /** 투입(발주필요)수량 — 화면의 `순소요량` */
  inp_qty?: number | string;
};

/** `POST /pur/mtrl/mrp/calc` — 선택한 수주 행 한 건에 대한 소요량 계산 */
export type MtrlMrpCalcPayload = {
  /** 품목코드(BOM 최상위 조립품) */
  gitnbr: string;
  /** 수량(BOM 전개 배수) */
  gnqty: number;
  /** 수주(출고)번호 */
  order_no: string;
  /** 수주(출고)순번 */
  order_seq: number;
};

export type MtrlMrpCalcResult = {
  rtn_cd: string;
  rtn_msg: string;
};
