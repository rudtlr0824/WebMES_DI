/** GET `/cd/item/{itm_grp_clss_cd}` — backend camelCase (nomlar taxminiy, map da bir nechta variant) */
export type CdItemListItem = {
  itmCd?: string;
  itmNm?: string;
  itmNo?: string;
  /** 규격 — PDF3 `ITM_SZ_NM` */
  itmSzNm?: string;
  /** PDF3 `N1ST_ITM_GRP_NM` */
  n1stItmGrpNm?: string;
  /** PDF3 `N2ND_ITM_GRP_NM` */
  n2ndItmGrpNm?: string;
  lrgClssNm?: string;
  lrgGrpNm?: string;
  midClssNm?: string;
  midGrpNm?: string;
  bssItmGrpNm?: string;
  itmGrpClssCd?: string;
  /** 사용여부 (N=사용 / Y=미사용) */
  deltFlg?: string;
};

/** GET `/cd/item/detail/{itm_cd}` — massiv elementi; POST/PUT body shu shaklga yaqin */
export type CdItemDetailItem = {
  itmCd?: string;
  prodLocCd?: string;
  prodLocNm?: string;
  itmNm?: string;
  itmSzNm?: string;
  itmGrpClssCd?: string;
  itmGrpClssNm?: string;
  uomCd?: string;
  uomNm?: string;
  uomWgt?: number;
  uomRunWgt?: number;
  ldTmVal?: number;
  lotVal?: number;
  abcCd?: string;
  abcNm?: string;
  gbn?: string;
  sfstkQty?: number;
  /** 조달구분 코드/코드명 — 공통코드 `L-800` (김연식 2026-09-16 확답) */
  itmLocCd?: string;
  itmLocNm?: string;
  /** 품질검사대상 `Y`/`N` (김연식 2026-09-16 확답) */
  actInspFlg?: string;
  /** 비고 */
  itmDesc?: string;
  deltFlg?: string;
  carItmNm?: string;
  chnlCd?: string;
};

export type CdItemWritePayload = {
  itmCd: string;
  prodLocCd: string;
  itmNm: string;
  itmSzNm: string;
  itmGrpClssCd: string;
  uomCd: string;
  uomWgt: number;
  ldTmVal: number;
  lotVal: number;
  abcCd: string;
  actInspCd: string;
  qltyInspCd: string;
  n1stItmGrpCd: string;
  n2ndItmGrpCd: string;
  itmOrdCd: string;
  sfstkQty: number;
  deltFlg: string;
  carItmNm: string;
  inspItmGrpCd: string;
  stoTmVal: number;
  cycTmVal: number;
  tactTmVal: number;
  moqQty: number;
  mtrlNmCd: string;
  /**
   * 조달구분 — Swagger `ItmInsRequest.itmLocCd`.
   * `subItmCd` 로 보내고 있었으나 그 필드는 조달구분이 아니라서 저장되지 않았다
   * (김연식 2026-09-16: "조달구분은 itmLocCd/itmLocNm 를 사용해야 합니다").
   */
  itmLocCd: string;
  /** 품질검사대상 `Y`/`N` — Swagger `ItmInsRequest.actInspFlg` */
  actInspFlg: string;
  /** 비고 — Swagger `ItmInsRequest.itmDesc` */
  itmDesc: string;
};

/** `GET /cd/item/image/{itm_cd}` — 품목 이미지 (base64 문자열) */
export type CdItemImageResponse = {
  itmCd?: string;
  /** base64 인코딩 문자열, 등록된 이미지가 없으면 `null` */
  img?: string | null;
  chnlCd?: string;
};

/**
 * GET `/cd/item-group?itmGrpClssCd=` — 1-daraja guruh (물품대그룹).
 * Backend `itmGrpCd`/`itmGrpNm` nomlari bilan ham qaytaradi (품목그룹관리
 * shu endpointni shunday o'qiydi) — ikkisi ham kutiladi.
 */
export type CdItemGroupListItem = {
  itmGrpClssCd?: string;
  n1stItmGrpCd?: string;
  n1stItmGrpNm?: string;
  itmGrpCd?: string;
  itmGrpNm?: string;
};

/** GET `/cd/item-group-detail/{n1st_itm_grp_cd}?itmGrpClssCd=` — 2-daraja guruh (물품중그룹) */
export type CdItemGroupDetailItem = {
  itmGrpClssCd?: string;
  n1stItmGrpCd?: string;
  n2ndItmGrpCd?: string;
  n2ndItmGrpNm?: string;
  itmGrpCd?: string;
  itmGrpNm?: string;
  /** Backend typo variant */
  n2stItmGrpCd?: string;
  n2stItmGrpNm?: string;
};

/** GET `/cd/item-rep` — code list for PROD_LOC_CD select */
export type CdItemRepItem = {
  chnlCd?: string;
  carTpCd?: string;
  carTpNm?: string;
  carTpSubNm?: string;
  coCd?: string;
  coNm?: string;
  deltFlg?: string;
};
