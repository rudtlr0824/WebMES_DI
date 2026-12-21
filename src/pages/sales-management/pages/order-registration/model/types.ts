export type MasterListRowItem = {
  id: number;
  slRlseNo: string;
  coCd: string;
  correspondent: string;
  orderNumber: string;
  orderReceiptDate: string;
  dueDate: string;
  workplace: string;
  address: string;
  phoneNumber: string;
  email: string;
  /** 수주 합계 금액 (`tot_amt`) — 표기는 그리드의 numberColumn 이 맡는다 */
  amount: number | null;
  note: string;
  /** 등록·수정 시각 (초까지) — 물품 내역 아래 `등록 시간 / 수정 시간` */
  creDt: string;
  updDt: string;
};

export type OrderRegistryItem = {
  turn: string;
  slRlseSeq: number;
  productNumber: string;
  productName: string;
  standard: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  itemExpireDate: string;
  note: string;
};

export type CatalogProduct = {
  id: number;
  productNumber: string;
  productName: string;
  standard: string;
  majorCategory: string;
  productGroup: string;
  inventory: number;
  signUp: number;
  unit: string;
};

export type SelectedItem = CatalogProduct & {
  quantity: number;
  note: string;
};

export type OrderRegistryPopupProps = {
  visible: boolean;
  slRlseNo: string | null;
  onClose: () => void;
  onConfirm: (items: SelectedItem[]) => void;
};
