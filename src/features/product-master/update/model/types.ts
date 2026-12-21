export type UpdateProductStore<T> = {
  selectedProduct: T | null;
  setSelectedProduct: (payload: T | null) => void;
};

export type Product = {
  itemNumber: string;
  itemName: string;
  specification: string;
  majorClassification: string;
  /** PDF3: `ITM_SZ_NM` */
  itmSzNm?: string;
  /** PDF3: `N1ST_ITM_GRP_NM` */
  n1stItmGrpNm?: string;
  /** PDF3: `N2ND_ITM_GRP_NM` */
  n2ndItmGrpNm?: string;
  imageUrl?: string;
  classification?: string;
  majorGroup?: string;
  qualityInspectionTarget?: string;
  usageStatus?: string;
  auxiliaryItemName?: string;
  classification2?: string;
  unit?: string;
  majorGroup2?: string;
  middleGroup?: string;
  itemGroup?: string;
  procurementClassification?: string;
};

