import { create } from "zustand";
import type { BusinessPartner, UpdateBusinessPartnerStore } from "./types";

export const useUpdateBusinessPartnerStore = create<UpdateBusinessPartnerStore<BusinessPartner>>(
  (set) => ({
    selectedBusinessPartner: null,
    setSelectedBusinessPartner: (payload) => set({ selectedBusinessPartner: payload }),
  })
);

