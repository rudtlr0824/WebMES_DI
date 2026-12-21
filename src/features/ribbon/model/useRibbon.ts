import { create } from "zustand";
import type { RibbonButton } from "./types";

type RibbonState = {
  /** 현재 활성 화면이 등록한 버튼 목록 */
  buttons: RibbonButton[];
  setButtons: (buttons: RibbonButton[]) => void;
  clear: () => void;
};

/** 전역 리본 상태 — 현재 화면이 버튼을 등록하면 공통 Ribbon 이 렌더링한다 */
export const useRibbon = create<RibbonState>((set) => ({
  buttons: [],
  setButtons: (buttons) => set({ buttons }),
  clear: () => set({ buttons: [] }),
}));
