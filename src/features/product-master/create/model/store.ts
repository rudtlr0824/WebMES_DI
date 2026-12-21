import { create } from "zustand";
import type { ProductCreateStore } from "./types";

export const useCreateProductStore = create<ProductCreateStore>((set) => ({
  isCreateProductOpen: false,
  setIsCreateProductOpen: (payload) => set({ isCreateProductOpen: payload }),
  productEntries: null,
  getProductEntries: (payload) => set({ productEntries: payload }),
}));

