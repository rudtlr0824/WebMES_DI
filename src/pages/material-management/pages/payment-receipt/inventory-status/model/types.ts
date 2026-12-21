export type MaterialListRow = {
  turn: number;
  productNumber: string;
  productName: string;
  standard: string;
  correspondent: string;
  currentStock: string;
};

export type PaymentDetailsRow = {
  receiptDate: string;
  acceptentceType: string;
  previousMonth: string;
  store: string;
  delivery: string;
  stockQuantity: string;
  storage: string;
  correspondent: string;
  note: string;
};

export type InventoryWarehouseRow = {
  storage: string;
  currentStock: string;
};
