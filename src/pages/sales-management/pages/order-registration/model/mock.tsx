import type { MasterListRowItem, OrderRegistryItem } from "./types";

const mockMasterRow = (id: number): MasterListRowItem => ({
  creDt: "",
  updDt: "",
  id,
  slRlseNo: "",
  coCd: "",
  correspondent: "(주)000000",
  orderNumber: "S240517-0001 / 김슬기",
  orderReceiptDate: "",
  dueDate: "",
  workplace: "",
  address: "",
  phoneNumber: "",
  email: "",
  amount: 270000,
  note: "",
});

export const masterListData: MasterListRowItem[] = [1, 2, 3].map(mockMasterRow);

export const orderRegistryData: Partial<OrderRegistryItem>[] = [
  {
    turn: "01",
    productNumber: "ATT11201",
    productName: "ACT-110",
    standard: "ACT-110",
  },
  {
    turn: "02",
    productNumber: "ATT11201",
    productName: "ACT-110",
    standard: "ACT-110",
  },
];
