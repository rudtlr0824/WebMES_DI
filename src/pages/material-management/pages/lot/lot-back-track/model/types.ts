/** 마스터 — 품목 한 줄 (시안 6726:38566) */
export type ItemRow = {
  /** 그리드 키 — 품목코드 */
  id: string;
  productNumber: string;
  productName: string;
  standard: string;
};

/** 디테일 1 — 보유 LOT 한 줄 (시안 6718:70548) */
export type HeldLotRow = {
  /** 그리드 키 — LOT 번호 */
  id: string;
  lotNo: string;
  inQuantity: number;
  outQuantity: number;
  /** 재고 */
  stock: number;
  /** 입고일자 */
  inDate: string;
};

/** 디테일 2 — 투입 LOT 한 줄 (시안 6718:70582) */
export type UsedLotRow = {
  id: string;
  customer: string;
  /** 수주번호 */
  orderNo: string;
  /** 작업지시번호 */
  workOrderNo: string;
  productNumber: string;
  productName: string;
  standard: string;
  /** 생산수량 */
  productionQuantity: number;
};
