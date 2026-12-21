import { create } from "zustand";
import type { DevelopmentCreateStore } from "./types";

export const useCreateDevelopmentStore = create<DevelopmentCreateStore>((set) => ({
  isCreateDevelopmentOpen: false,
  setIsCreateDevelopmentOpen: (payload) => set({ isCreateDevelopmentOpen: payload }),
  developmentEntries: null,
  getDevelopmentEntries: (payload) => set({ developmentEntries: payload }),
}));
