import { create } from "zustand";
import type { Product, UpdateProductStore } from "./types";

export const useUpdateProductStore = create<UpdateProductStore<Product>>(
  (set) => ({
    selectedProduct: null,
    setSelectedProduct: (payload) => set({ selectedProduct: payload }),
  })
);

