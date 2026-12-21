export type StockStatusRow = {
  id: string;
  turn: string;
  correspondent: string;
  storage: string;
  acceptenceType: string;
  receiptDate: string;
  stockNumber: string;
  classification: string;
  firstGroup: string;
  secondGroup: string;
  productNumber: string;
  productName: string;
  standard: string;
  /** 서버는 `2.00000` 같은 문자열로 준다 — 숫자로 바꿔 쉼표 표기에 맡긴다 */
  quantity: number | null;
  unit: string;
  receivingRemarks: string;
};
