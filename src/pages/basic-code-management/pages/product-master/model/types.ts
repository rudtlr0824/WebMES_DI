import type { Item } from "@/entities/item/api/types";
import type { Rout } from "@/entities/rout";

export type ProductStoreType = {
  selectedProduct: Item | null;
  setSelectedProduct: (payload: Item | null) => void;
  selectedRout: Rout | null;
  setSelectedRout: (payload: Rout | null) => void;
};
