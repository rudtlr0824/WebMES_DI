/** `GET /sal/sl/result/list` — 세 값 모두 필수 */
export type SlResultListParams = {
  fm_dt: string;
  to_dt: string;
  area_cd: string;
};

/** 수주 품목 한 줄 — 같은 수주번호가 품목 수만큼 되풀이된다 */
export type SlResultListItem = {
  sl_rlse_no?: string | null;
  sl_rlse_dt?: string | null;
  /** 납기일 */
  due_dt?: string | null;
  /** 확정납기일 — 비어 있는 행이 많아 화면에는 `due_dt` 를 쓴다 */
  due_fx_dt?: string | null;
  sl_co_cd?: string | null;
  /** 수주처명 — 화면의 `거래처` */
  co_nm?: string | null;
  itm_cd?: string | null;
  itm_nm?: string | null;
  itm_sz_nm?: string | null;
  uom_nm?: string | null;
  sl_itm_qty?: number | string | null;
  /** 수주단가 */
  sl_itm_prc_val?: number | string | null;
  /** 공급가 */
  sl_itm_amt?: number | string | null;
  /** 부가세 */
  sl_itm_tax_amt?: number | string | null;
  /** 합계 (공급가 + 부가세) */
  sum_amt?: number | string | null;
  sl_itm_rmk?: string | null;
};
