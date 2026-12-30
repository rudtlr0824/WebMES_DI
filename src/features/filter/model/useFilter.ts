import { create } from "zustand";
import { type FilterStore } from "./types";
import { defaultPeriod } from "@/shared/utils/defaultPeriod";

export const useFilter = create<FilterStore>((set) => ({
  values: defaultPeriod(),
  setValues: (payload) => set({ values: payload }),
}));
