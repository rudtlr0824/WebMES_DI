import { create } from "zustand";
import { keepTabStates } from "@/shared/hooks/useTabState";
import { type TabsStore } from "./types";

export const useTabsStore = create<TabsStore>((set) => ({
  activeTab: null,
  setActiveTab: (payload) => set({ activeTab: payload }),
  storedTabs: JSON.parse(sessionStorage.getItem("stored-tabs") ?? "[]") || [],
  setStoredTabs: (payload) => {
    // 닫힌 탭이 기억하던 화면 상태는 버린다 — 다시 열면 새로 시작한다
    keepTabStates(payload.map((tab) => tab.path ?? ""));
    set({ storedTabs: payload });
  },
}));
