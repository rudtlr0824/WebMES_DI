import { create } from "zustand";

/**
 * VER.3 C-4: 리본 접기(collapse) 상태 — 탭 바의 ▾ 토글과 화면의 리본(FilterGroup)이
 * 공유한다. 접으면 리본 바가 숨겨져 콘텐츠 영역이 넓어진다 (UI GUIDE 02. Tab).
 * 전역 1개 상태(세션 내 유지, 새로고침 시 펼침으로 초기화).
 */
type RibbonCollapseStore = {
  collapsed: boolean;
  toggle: () => void;
  setCollapsed: (collapsed: boolean) => void;
};

export const useRibbonCollapse = create<RibbonCollapseStore>((set) => ({
  collapsed: false,
  toggle: () => set((state) => ({ collapsed: !state.collapsed })),
  setCollapsed: (collapsed) => set({ collapsed }),
}));
