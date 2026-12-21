import { create } from "zustand";
import type { PerformanceEntryActions } from "@/features/performance-registry/ui/Form";

/**
 * VER.3 [1402] — 리본 버튼의 동작이 각각 다른 패널 안에 있어서,
 * 패널이 여기에 동작을 올려 두고 Page 가 모아서 리본에 등록한다
 * ([1707] 자주검사 항목관리와 같은 방식).
 */
type StatusCheckActions = {
  /** 실적현황 확인 모달 열기 */
  open: () => void;
  /** 공정 LOT 이 정해져야 열 수 있다 */
  canOpen: boolean;
};


type MaterialActions = {
  /** 투입자재이력 모달 열기 */
  openHistory: () => void;
  save: () => void;
  canSave: boolean;
};

type PerformanceRibbonStore = {
  statusCheck: StatusCheckActions | null;
  setStatusCheck: (actions: StatusCheckActions | null) => void;
  /** 실적등록 폼의 추가 · 삭제 · 저장 — 리본 행추가 · 행삭제 · 저장이 부른다 */
  entry: PerformanceEntryActions | null;
  setEntry: (actions: PerformanceEntryActions | null) => void;
  materials: MaterialActions | null;
  setMaterials: (actions: MaterialActions | null) => void;
};

export const usePerformanceRibbon = create<PerformanceRibbonStore>((set) => ({
  statusCheck: null,
  setStatusCheck: (statusCheck) => set({ statusCheck }),
  entry: null,
  setEntry: (entry) => set({ entry }),
  materials: null,
  setMaterials: (materials) => set({ materials }),
}));
