/** 마스터 — 품목 한 줄 (시안 6564:66883) */
export type ItemRow = {
  /** 그리드 키 — 품목코드 */
  id: string;
  turn: string;
  productNumber: string;
  productName: string;
  standard: string;
  /** 현 재고 */
  currentStock: number;
};

/** 디테일 1 — 수불 한 줄 (시안 6564:66929) */
export type InaudRow = {
  id: string;
  /** 수불일자 */
  inaudDate: string;
  /** 수불유형 */
  inaudType: string;
  /** 전월이월 */
  carriedOver: number;
  /** 입고 / 출고 */
  inQuantity: number;
  outQuantity: number;
  /** 재고수량 */
  stockQuantity: number;
  warehouse: string;
  /** 상대창고 */
  counterWarehouse: string;
  customer: string;
  note: string;
};

/** 디테일 2 — 창고별 재고현황 (시안 6564:66969) */
export type WarehouseStockRow = {
  id: string;
  warehouse: string;
  currentStock: number;
};
