export type OrderGridRow = {
  id: number;
  orderNumber: string;
  orderReceiptDate: string;
  dueDate: string;
  correspondent: string;
  productNumber: string;
  productName: string;
  standard: string;
  unit: string;
  quantity: number | null;
  unitPrice: number | null;
  supplyPrice: number | null;
  surtax: number | null;
  total: number | null;
  note: string;
};
