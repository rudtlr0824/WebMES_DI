export type ManJbRouteListParams = {
  prodOrdNo: string;
  procLotNo?: string | null;
};

export type ManJbRoute = {
  rn: number;
  prodOrdNo: string;
  gbn: string;
  procLotNo: string;
  routCd: string;
  routNm: string;
  routSeq: number;
  prodClssCd: string;
  prodClssNm: string;
  chnlCd: string;
  clzFlg: "Y" | "N" | string;
  routItmCd: string;
  n1stItmGrpNm: string;
};

export type ManJbPerformanceHistoryParams = {
  prodOrdNo: string;
  routCd: string;
  procLotNo?: string | null;
};

export type ManJbPerformanceHistory = {
  rn: number;
  prodOrdNo: string;
  prodOrdSeq: number;
  procLotNo: string;
  itmCd: string;
  itmNm: string;
  routCd: string;
  routNm: string;
  routSeq: number;
  prodClssCd: string;
  prodClssNm: string;
  chnlCd: string;
  makeDt: string;
  makeEndDt: string;
  locCd: string;
  locNm: string;
  makeUsrId: string;
  makeUsrNm: string;
  itmQty: number;
  eqNo: string;
  eqNm: string;
  moldNo: string;
  moldNm: string;
  routItmCd: string;
  custItmCd: string | null;
  clzFlg: "Y" | "N" | string;
  n2ndRoutRmk: string;
};

export type ManJbMaterialListParams = {
  lotDivNo: string;
};

/** GET /man/jb/mtrl-his — query: ordNo (작업지시번호 / prodOrdNo) */
export type ManJbMaterialHistoryParams = {
  ordNo: string;
};

export type ManJbMaterialHistory = {
  ordNo: string;
  ordSeq: number;
  insrlNo: string;
  insrlSeq: number;
  itmCd: string;
  itmNm: string;
  itmSzNm: string | null;
  inaudQty: number;
  creDt: string;
  inaudRmk: string | null;
};

export type ManJbMaterial = {
  mtrlItmCd: string;
  mtrlItmSeq: number;
  itmNm: string;
  itmSzNm: string;
  ttlQty: number;
  inaudQty: number;
  rmnQty: number;
  lotDivNo: string;
  lotDivSeq: number;
  ordNo: string;
  ordSeq: number;
};

/**
 * POST /man/jb/insert — 2026-10-09 백엔드(B2)부터 실적 칸도 함께 받는다.
 * 예전에는 작지번호·공정품목만 받아 빈 실적을 만들었다 (#367).
 */
export type ManJbInsertBody = {
  prodOrdNo: string;
  routItmCd: string;
  makeDt?: string | null;
  makeEndDt?: string | null;
  makeUsrId?: string | null;
  itmQty?: number | null;
  eqNo?: string | null;
  moldNo?: string | null;
  clzFlg?: string | null;
  n2ndRoutRmk?: string | null;
  locCd?: string | null;
};

/** POST /man/jb/insert 응답 — 새 실적 번호 `data.procLotNo` (B2) */
export type ManJbInsertResponse = ManJbMutationResponse & {
  data?: { procLotNo?: string | null } | null;
};

export type ManJbUpdateBody = {
  prodOrdNo: string;
  procLotNo: string;
  prodOrdSeq: number;
  makeDt: string;
  makeEndDt: string;
  makeUsrId: string;
  itmQty: number;
  eqNo: string;
  moldNo: string;
  clzFlg: string;
  n2ndRoutRmk: string;
  locCd: string;
};

export type ManJbDeleteParams = {
  procLotNo: string;
  routItmCd: string;
};

export type ManJbMutationResponse = {
  rtnCd: string;
  rtnMsg: string;
};

export type ManInaudSaveItem = {
  itmCd: string;
  qty: number;
  locCd: string;
  ordNo: string;
  ordSeq: number;
  inaudPrc: number;
  routCd: string;
  clzFlg: string;
  slOrdNo: string;
  slOrdSeq: number;
  inaudFlg: string;
  lotNo: string;
  inspNo: string;
  inpLotNo: string;
  prvOrdNo: string;
  prvOrdSeq: number;
  lotDivNo: string;
  inaudRmk: string | null;
};

export type ManInaudSaveUpdateItem = {
  insrlNo: string;
  insrlSeq: number;
  qty: number;
  inaudRmk: string | null;
};

export type ManInaudSaveDeleteItem = {
  insrlNo: string;
  insrlSeq: number;
};

export type ManInaudSaveBody = {
  areaCd: string;
  inaudDt: string;
  rqstEmpeId: string;
  coNo: string;
  ordTpCd: string;
  inaudOrgNo: string;
  insertList: ManInaudSaveItem[];
  updateList: ManInaudSaveUpdateItem[];
  deleteList: ManInaudSaveDeleteItem[];
};

export type ManInaudSaveResponse = {
  rtnCd: string;
  rtnMsg: string;
};

// ─── Man Prod Status Check (불량 / 비가동 / 금형점검) ─────────────────────────

export type ManProdStatusListParams = { procLotNo: string };

/** Actual list response shape returned by /man/prod/{bad,idle,mold}/list — not the BaseResponse envelope */
export type ManProdListResponse<T> = { items: T[]; count: number };

export type ManProdBadRow = {
  proc_lot_no: string;
  proc_bad_cd: string;
  proc_bad_nm: string | null;
  itm_qty: number;
  itm_bad_rmk: string | null;
};

// Note: list responses are passed through raw (no camelCase transform), so these
// types mirror the actual snake_case keys returned by the backend.
export type ManProdIdleRow = {
  proc_lot_no: string;
  idle_bad_cd: string;
  idle_bad_nm: string;
  idle_mnts: number;
  idle_rmk: string | null;
};

export type ManProdMoldRow = {
  proc_lot_no: string;
  mold_insp_cd: string;
  mold_insp_nm: string | null;
  insp_qty: number;
  mold_insp_rmk: string | null;
};

export type ManProdBadCreateBody = {
  proc_lot_no: string;
  proc_bad_cd: string;
  itm_qty: number;
  itm_bad_rmk: string;
};

export type ManProdBadUpdateBody = ManProdBadCreateBody;
export type ManProdBadDeleteBody = { proc_lot_no: string; proc_bad_cd: string };

export type ManProdIdleCreateBody = {
  proc_lot_no: string;
  idle_bad_cd: string;
  idle_mnts: number;
  idle_rmk: string;
};

export type ManProdIdleUpdateBody = ManProdIdleCreateBody;
export type ManProdIdleDeleteBody = { proc_lot_no: string; proc_idle_cd: string };

export type ManProdMoldCreateBody = {
  proc_lot_no: string;
  mold_insp_cd: string;
  insp_qty: number;
  mold_insp_rmk: string;
};

export type ManProdMoldUpdateBody = ManProdMoldCreateBody;
export type ManProdMoldDeleteBody = { proc_lot_no: string; proc_mold_cd: string };

export type ManProdMutationResponse = { rtnCd: string; rtnMsg: string };
