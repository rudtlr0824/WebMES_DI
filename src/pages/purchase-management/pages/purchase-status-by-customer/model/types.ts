export type PurchaseStatusRow = {
  /** 그리드 키 — 응답에 고유키가 없어 조합해서 만든다 */
  id: string;
  /** 거래처번호 — 필터가 코드로 거른다 (유진선 2026-08-19: 거래처는 /cd/co-call) */
  customerCode: string;
  customer: string;
  productNumber: string;
  productName: string;
  standard: string;
  receiptDate: string;
  /** 입고수량 — 응답의 inaud_qty (유진선 2026-08-19: 입고일자와 입고단가 사이) */
  receiptQuantity: number;
  unitPrice: number;
  amount: number;
};
