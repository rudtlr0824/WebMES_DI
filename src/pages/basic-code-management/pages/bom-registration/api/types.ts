/** GET /cd/bom — 다단계 BOM (TreeList) 한 행 */
export type BomListItem = {
  rn: number;
  /** 단계 (Level) */
  lvl: number;
  /** 품명 */
  itmDesc: string;
  cmpoCd1: string;
  assyCd1: string;
  /** 품번 (자재/구성품 코드) */
  cmpoCd: string;
  /** 상위 조립품 코드 (부모) */
  assyCd: string;
  locRmk: string;
};

/** GET /cd/bom/dtl — 품목 목록 한 행 */
export type BomDtlItem = {
  chk: string;
  rn: number;
  /** 품번 */
  cmpoCd: string;
  /** 품명 */
  itmNm: string;
  /** 규격 */
  itmSzNm: string;
  /** 단위 코드 */
  uomCd: string;
  uomNm: string;
  /** 수량 */
  inpQty: number;
  torVal: number;
  /** 공정 코드 */
  routCd: string;
  /** 비고 */
  bomDesc: string;
  /** 순번 */
  assySeq: number;
  /** 공정명 */
  routNm: string;
  locRmk: string;
  /** 유효기간 From */
  useStDt: string;
  /** 유효기간 To */
  useEndDt: string;
  itmInclFlg: string;
};

/** POST /cd/bom — Insert Bom */
export type BomInsertPayload = {
  cmpoCd: string;
  assyCd: string;
  routCd: string;
  inpQty: number;
  torVal: number;
  bomDesc: string;
  locRmk: string;
  useStDt: string;
  useEndDt: string;
};

/** PUT /cd/bom — Update Bom */
export type BomUpdatePayload = BomInsertPayload & {
  assySeq: number;
  /**
   * 바꿀 새 자품번 — 이때 `cmpoCd` 는 행을 찾는 기존 자품번이다. 품번을 바꾸지
   * 않으면 보내지 않는다 (빈 문자열은 서버가 받지 않는다).
   * 백엔드 Notion [Back] 2026-10-19 답변 (10/20): 기존 PUT 에 선택 필드로 추가
   */
  newCmpoCd?: string | null;
};

/** DELETE /cd/bom — query params */
export type BomDeleteParams = {
  assy_cd: string;
  cmpo_cd: string;
  assy_seq: number;
};

/** GET /cd/item/{itm_grp_clss_cd} — 상위품번 / 품번 콤보 항목 */
export type CdItemOption = {
  itmCd?: string;
  itmNm?: string;
  /** 규격 */
  itmSzNm?: string;
  /** 단위 */
  uomCd?: string;
  uomNm?: string;
  /** 분류 — `M` 원자재 / `B` 부자재 / `W` 반제품 / `G` 제품 … */
  itmGrpClssCd?: string;
  /** 분류명 — 품번 콤보의 `분류` 컬럼 (검수3 #70) */
  itmGrpClssNm?: string;
};
