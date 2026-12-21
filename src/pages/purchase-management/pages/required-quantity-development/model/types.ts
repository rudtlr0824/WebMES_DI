export type OrderListRow = {
  /** `수주번호::순번` — 소요량 계산 요청을 만들 때 그대로 되돌려 쓴다 */
  id: string;
  turn: number;
  orderNumber: string;
  orderRecipient: string;
  productNumber: string;
  productName: string;
  standard: string;
  quantity: number;
};

export type MaterialRequirementRow = {
  id: string;
  purchaserName: string;
  productNumber: string;
  productName: string;
  standard: string;
  unitPrice: number;
  totalAmount: number;
  purchaseOrderQuantity: number;
  /** 재고 — API 응답에 대응 필드가 없어 비워 둔다 (아래 map.ts 주석 참고) */
  inventory: number | null;
  netRequirement: number;
};
