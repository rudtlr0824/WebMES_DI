/** 마스터 — 품목 한 줄 (시안 6718:69971) */
export type ItemRow = {
  /** 그리드 키 — 품목코드 */
  id: string;
  productNumber: string;
  productName: string;
  standard: string;
  /** 재고 */
  stock: number;
};

/** 디테일 1 — LOT 한 줄 (시안 6718:70008) */
export type LotRow = {
  /** 그리드 키 — LOT 번호 */
  id: string;
  lotNo: string;
  inQuantity: number;
  outQuantity: number;
  /** 재고 */
  stock: number;
  /** 입고일자 */
  inDate: string;
  /** 비고 — 응답의 `remark` */
  note: string;
};

/** 디테일 2 — LOT 수불 한 줄 (시안 6718:70043) */
export type LotInaudRow = {
  id: string;
  /** 일자 */
  inaudDate: string;
  inQuantity: number;
  outQuantity: number;
  /** 재고수량 */
  stockQuantity: number;
  customer: string;
};
