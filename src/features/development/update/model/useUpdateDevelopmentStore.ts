import { create } from "zustand";
import type { Development, UpdateDevelopmentStore } from "./types";

export const useUpdateDevelopmentStore = create<UpdateDevelopmentStore<Development>>(
  (set) => ({
    selectedDevelopment: null,
    setSelectedDevelopment: (payload) => set({ selectedDevelopment: payload }),
  })
);
