/** 마스터 — 수주 한 줄 (시안 6718:70076) */
export type OrderRow = {
  /** 그리드 키 — 수주번호 */
  id: string;
  /** 수주번호 */
  orderNo: string;
  customer: string;
};

/** 디테일 1 — 작업지시 한 줄 (시안 6718:70280) */
export type WorkOrderRow = {
  id: string;
  /** 작업지시번호 */
  workOrderNo: string;
  /** 순번 */
  turn: number;
  /** 품목 */
  itemCode: string;
  itemName: string;
  standard: string;
  quantity: number;
  note: string;
  /** 아래 `LOT 목록` 을 부를 때 쓰는 값 — 화면에는 나오지 않는다 */
  ordNo: string;
  ordSeq: number;
};

/** 디테일 2 — 사용 LOT 한 줄 (시안 6718:70316) */
export type LotRow = {
  id: string;
  productNumber: string;
  productName: string;
  standard: string;
  /** 출고일 */
  outDate: string;
  lotNo: string;
  /** 입고일 */
  inDate: string;
  /** 불출수량 */
  issuedQuantity: number;
};
