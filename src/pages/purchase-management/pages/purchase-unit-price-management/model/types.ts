/** 마스터 — 품목별 매입단가 한 줄 */
export type UnitPriceMasterRow = {
  /** 그리드 키 — 품목코드 */
  id: string;
  turn: number;
  /** 품목그룹분류명 */
  category: string;
  firstGroup: string;
  secondGroup: string;
  productNumber: string;
  productName: string;
  standard: string;
  /** 매입처명 */
  purchaser: string;
  /** 단가적용일자 */
  applyDate: string;
  unit: string;
  unitPrice: number;
  currency: string;
  updatedAt: string;
};

/** 디테일 — 한 품목의 단가 이력 한 줄 */
export type UnitPriceHistoryRow = {
  /** 그리드 키 — 이력은 거래처+적용일자+업태로 구분된다 */
  id: string;
  turn: number;
  customerCode: string;
  customer: string;
  /** 거래처 품목코드 / 품목명 */
  customerItemCode: string;
  customerItemName: string;
  applyDate: string;
  unitPrice: number;
  /** 통화 이름 (화면) */
  currency: string;
  /** 통화 코드 — S-007 (KRW, USD …), 저장에는 이 값이 간다 */
  currencyCode: string;
  /** 주거래처 여부 — 응답은 0/1 */
  isMainCustomer: boolean;
  /** 현재단가 여부 — 응답은 0/1 */
  isCurrentPrice: boolean;
  /** 변경이력설명 */
  changeNote: string;
  /** 품목업태구분 — 수정·삭제 경로에 필요 */
  businessType: string;
};
