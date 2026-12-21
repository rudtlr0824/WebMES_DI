type ProductEntries = {
  itemNumber: string;
  itemName: string;
  specification: string;
};

export type ProductCreateStore = {
  isCreateProductOpen: boolean;
  setIsCreateProductOpen: (payload: boolean) => void;
  productEntries: ProductEntries | null;
  getProductEntries: (payload: ProductEntries | null) => void;
};

