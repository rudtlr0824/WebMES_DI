/** `GET /pur/ord/result/list` — 조회 기간은 일 단위 */
export type PurOrdResultListParams = {
  fm_dt: string;
  to_dt: string;
  /** 지역코드 — 다른 화면과 동일하게 본사(001) */
  area_cd?: string;
  /** 매입처코드 (선택) — 조회단 `매입처` (검수3 #75) */
  pur_co_cd?: string;
  /** 마감여부 (선택) — 미지정 시 마감/미마감 모두 조회 */
  pur_clz_flg?: string;
};

export type PurOrdResultListItem = {
  rn?: number;
  area_cd?: string;
  area_nm?: string;
  /** 발주번호(-순번 포함) */
  pur_ord_no?: string;
  pur_ord_seq?: number;
  co_cd?: string;
  /** 매입처명 — 화면의 `거래처명` */
  co_nm?: string;
  pur_dt?: string;
  /** 납기일 */
  pur_due_dt?: string;
  itm_cd?: string;
  itm_nm?: string;
  itm_sz_nm?: string;
  n1st_itm_grp_nm?: string;
  mtrl_nm_nm?: string;
  uom_cd?: string;
  uom_nm?: string;
  pur_qty?: number | string;
  /** 발주잔량 */
  pur_rmn_qty?: number | string;
  /** 매입단가 — 화면의 `단가` */
  co_ut_prc?: number | string;
  /** 공급가액 */
  sply_amt?: number | string;
  /** 부가세액 */
  vat_amt?: number | string;
  /** 발주금액(공급가액+부가세) */
  pur_amt?: number | string;
  /** 통화명 */
  curr_nm?: string;
  pur_itm_rmk?: string;
  chnl_cd?: string;
  /** 품목그룹분류명 — 화면의 `분류` */
  itm_grp_clss_nm?: string;
  pur_clz_flg?: string;
  is_checkd?: number | string;
  pur_sl_rlse_no?: string;
  sl_co_nm?: string;
};
