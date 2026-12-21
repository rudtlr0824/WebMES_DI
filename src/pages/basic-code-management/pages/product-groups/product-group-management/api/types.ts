/**
 * GET /cd/item-group, GET /cd/item-group-detail 응답 항목.
 * 백엔드 응답 필드명이 확정 전이라 itmGrp* / n1st*·n2nd* 둘 다 대응(방어적).
 */
export type ItemGroupItem = {
  /** 대분류/중분류 코드 */
  itmGrpCd?: string;
  /** 설명 */
  itmGrpNm?: string;
  /** 그룹구분 (대분류) / 부모 대분류의 그룹구분 (중분류) */
  itmGrpClssCd?: string;
  itmGrpClssNm?: string;
  /** 부모: 대분류='T', 중분류=대분류코드 */
  prntItmGrpCd?: string;
  /** 사용여부 (N=사용 / Y=미사용) */
  deltFlg?: string;
  // 백엔드 대체 필드명(product-master 응답 형태) 폴백
  n1stItmGrpCd?: string;
  n1stItmGrpNm?: string;
  n2ndItmGrpCd?: string;
  n2ndItmGrpNm?: string;
};

/** POST/PUT /cd/item-group 요청 바디 */
export type ItemGroupWritePayload = {
  itmGrpCd: string;
  itmGrpNm: string;
  itmGrpClssCd: string;
  prntItmGrpCd: string;
  deltFlg: string;
};
