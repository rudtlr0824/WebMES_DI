import { create } from "zustand";
import { type FilterStore } from "./types";
import dayjs from "dayjs";

export const useFilter = create<FilterStore>((set) => ({
  values: {
    start: dayjs().subtract(1, "month").format("YYYY-MM-DD"),
    end: dayjs().format("YYYY-MM-DD"),
  },
  setValues: (payload) => set({ values: payload }),
}));
