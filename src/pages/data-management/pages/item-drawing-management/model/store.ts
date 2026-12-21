import { create } from "zustand";
import type { DrawingHistoryHandlers } from "@/features/drawing-history";

/**
 * [1802] 품목도면관리 — 디테일 리스트가 2개(제품도면 이력 / 작업표준서 이력)인 화면의
 * 리본 연결 버스. 디자이너 프로세스(2026-07-14):
 *  - 행추가: 디테일 영역 미선택 → 대상 리스트를 먼저 선택(드롭다운)
 *            디테일 영역 선택   → 해당 리스트에 바로 추가
 *  - 행삭제: 선택된 디테일 리스트의 선택 행을 삭제
 */
export type DrawingDetailKey = "product" | "work";

type ItemDrawingStore = {
  /** 마지막으로 클릭/포커스한 디테일 영역 (없으면 null) */
  activeDetail: DrawingDetailKey | null;
  setActiveDetail: (key: DrawingDetailKey | null) => void;

  productPanel: DrawingHistoryHandlers | null;
  setProductPanel: (p: DrawingHistoryHandlers | null) => void;

  workPanel: DrawingHistoryHandlers | null;
  setWorkPanel: (p: DrawingHistoryHandlers | null) => void;
};

export const useItemDrawingStore = create<ItemDrawingStore>((set) => ({
  activeDetail: null,
  setActiveDetail: (activeDetail) => set({ activeDetail }),
  productPanel: null,
  setProductPanel: (productPanel) => set({ productPanel }),
  workPanel: null,
  setWorkPanel: (workPanel) => set({ workPanel }),
}));

/** 현재 활성 디테일의 패널 동작 묶음 (없으면 null) */
export const getActivePanel = (): DrawingHistoryHandlers | null => {
  const s = useItemDrawingStore.getState();
  if (s.activeDetail === "product") return s.productPanel;
  if (s.activeDetail === "work") return s.workPanel;
  return null;
};
