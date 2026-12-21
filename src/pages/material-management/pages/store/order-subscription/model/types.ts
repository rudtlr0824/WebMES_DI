export type PurchasersListRow = {
  /** 거래처코드(coNo) — 상세 조회 키 */
  id: string;
  purchaserCode: string;
  purchaserName: string;
};

export type OrderInfoRow = {
  /** 발주번호 + 상세순번 */
  id: string;
  turn: string;
  orderDate: string;
  orderNumber: string;
  productNumber: string;
  productName: string;
  standard: string;
  unit: string;
  inpection: string;
  orderQuantity: number;
  remainingAmount: number;
  quantityReceived: number;
  unitPrice: number;
  amount: number;
  note: string;
  /** 가입고 등록에 그대로 보내는 값 — 화면에는 나오지 않는다 */
  purOrdNo: string;
  purOrdSeq: string;
};
