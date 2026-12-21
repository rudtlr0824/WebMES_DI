import type { ProductStoreType } from "./types";
import { create } from "zustand";

export const useProductMasterStore = create<ProductStoreType>((set) => ({
  selectedProduct: null,
  setSelectedProduct: (payload) => set({ selectedProduct: payload }),
  selectedRout: null,
  setSelectedRout: (payload) => set({ selectedRout: payload }),
}));
