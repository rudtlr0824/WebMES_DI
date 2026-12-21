/** 마스터 — 매입처별 정산 한 줄 */
export type SettlementMasterRow = {
  /** 그리드 키 — 거래처코드 */
  id: string;
  customerCode: string;
  customer: string;
  /** 전월 금액 */
  carriedAmount: number;
  /** 당월 금액 */
  currentAmount: number;
};

/** 디테일 — 입고검수 한 줄 (마감 대상) */
export type SettlementDetailRow = {
  /** 그리드 키 — 입고검수번호 + 순번 */
  id: string;
  receiptNumber: string;
  receiptSeq: number;
  productNumber: string;
  productName: string;
  standard: string;
  /** 입고검수금액 */
  amount: number;
  /** 검수비고 */
  note: string;
  /** 마감 여부 — 응답은 Y/N */
  isClosed: boolean;
  /** 마감일자 */
  closedDate: string;
};
