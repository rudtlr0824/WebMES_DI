export type PurchaseOrderRow = {
  /** 그리드 키 — 발주번호 + 발주순번 조합 (응답에 단일 키가 없다) */
  id: string;
  purchaseOrderNumber: string;
  /** 발주일 `pur_dt` (유진선 11-04 [1501] 추가) */
  orderDate: string;
  dueDate: string;
  category: string;
  correspondent: string;
  productNumber: string;
  productName: string;
  standard: string;
  unit: string;
  orderQuantity: number;
  remainingQuantity: number;
  currency: string;
  unitPrice: number;
  supplyPrice: number;
  surtax: number;
  amount: number;
  itemNote: string;
  /** 완료 — 발주 마감 여부 `pur_clz_flg` (Y/N) */
  closed: string;
};
