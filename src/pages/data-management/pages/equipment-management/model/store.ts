import { create } from "zustand";
import type { DrawingHistoryHandlers } from "@/features/drawing-history";

/**
 * 설비도면 이력(Detail) 패널이 공통 리본에 노출하는 동작 묶음.
 * 리본은 전역 1개뿐이라 핸들러는 패널에 유지하고 이 스토어를 버스 삼아 올린다.
 * Page 가 리본에 등록하고, onClick 시점에 getState() 로 읽어 오래된 클로저를 피한다.
 * ([1101] 품목그룹관리 / 시스템분류코드와 동일한 패턴)
 */
type EquipmentManagementRibbonStore = {
  detailRibbon: DrawingHistoryHandlers | null;
  setDetailRibbon: (r: DrawingHistoryHandlers | null) => void;
};

export const useEquipmentManagementRibbon =
  create<EquipmentManagementRibbonStore>((set) => ({
    detailRibbon: null,
    setDetailRibbon: (detailRibbon) => set({ detailRibbon }),
  }));
