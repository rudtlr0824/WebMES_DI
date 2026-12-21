export type PurchasersListRow = {
  /** 거래처코드(coNo) — 상세 조회 키 */
  id: string;
  purchaserCode: string;
  purchaserName: string;
};

export type OrderInfoRow = {
  /** 가입고번호 + 가입고 상세순번 */
  id: string;
  turn: string;
  orderDate: string;
  orderNumber: string;
  productNumber: string;
  productName: string;
  standard: string;
  subscriptionQuantity: number;
  remainingAmount: number;
  unit: string;
  unitPrice: number;
  amount: number;
  subscriptionNumber: string;
  note: string;
  /** 정입고할 수량 — 처음엔 잔량, 표에서 고칠 수 있다 */
  quantityReceived: number;
  /** `POST /inaud/rgu` 키 — 발주번호·순번, 원본 가입고번호·순번 */
  purOrdNo: string;
  purOrdSeq: string;
  inaudTmpNo: string;
  inaudTmpSeq: string;
};

/** 정입고 내역 팝업 한 줄 — `GET /inaud/rgu/history` */
export type RguHistoryRow = {
  /** 입고번호 + 순번 */
  id: string;
  turn: string;
  receiptDate: string;
  stockNumber: string;
  companyName: string;
  productNumber: string;
  productName: string;
  standard: string;
  orderQuantity: number;
  subscriptionQuantity: number;
  stockQuantity: number;
  remainingQuantity: number;
  unit: string;
  unitPrice: number;
  amount: number;
  orderSeqNum: string;
  note: string;
  /** 삭제 키 */
  insrlNo: string;
  insrlSeq: string;
  ordNo: string;
  ordSeq: string;
};
