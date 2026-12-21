import { create } from "zustand";
import type { BusinessPartnerCreateStore } from "./types";

export const useCreateBusinessPartnerStore = create<BusinessPartnerCreateStore>((set) => ({
  isCreateBusinessPartnerOpen: false,
  setIsCreateBusinessPartnerOpen: (payload) => set({ isCreateBusinessPartnerOpen: payload }),
  businessPartnerEntries: null,
  getBusinessPartnerEntries: (payload) => set({ businessPartnerEntries: payload }),
}));

