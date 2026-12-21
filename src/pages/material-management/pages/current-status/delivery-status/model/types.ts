export type DeliveryStatusRow = {
  id: string;
  turn: string;
  correspondent: string;
  storage: string;
  acceptenceType: string;
  deliveryDate: string;
  shipmentNumber: string;
  productNumber: string;
  productName: string;
  standard: string;
  /** 서버는 `45.00000` 같은 문자열로 준다 — 숫자로 바꿔 쉼표 표기에 맡긴다 */
  quantity: number | null;
  unit: string;
  deliveryNote: string;
};
