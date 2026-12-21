import type {
  InventoryWarehouseRow,
  MaterialListRow,
  PaymentDetailsRow,
} from "./types";

export const materialListData: MaterialListRow[] = [
  {
    turn: 1,
    productNumber: "",
    productName: "",
    standard: "",
    correspondent: "",
    currentStock: "",
  },
  {
    turn: 2,
    productNumber: "",
    productName: "",
    standard: "",
    correspondent: "",
    currentStock: "",
  },
];

export const paymentDetailsData: PaymentDetailsRow[] = [
  {
    receiptDate: "",
    acceptentceType: "",
    previousMonth: "",
    store: "",
    delivery: "",
    stockQuantity: "",
    storage: "",
    correspondent: "",
    note: "",
  },
  {
    receiptDate: "",
    acceptentceType: "",
    previousMonth: "",
    store: "",
    delivery: "",
    stockQuantity: "",
    storage: "",
    correspondent: "",
    note: "",
  },
];

export const inventoryWarehouseData: InventoryWarehouseRow[] = [
  {
    storage: "",
    currentStock: "",
  },
  {
    storage: "",
    currentStock: "",
  },
];
