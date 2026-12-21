import { create } from "zustand";

/**
 * 패널이 공통 리본에 노출하는 동작 묶음.
 * 리본은 전역 1개뿐이라 대분류(Master)·중분류(Detail) 두 패널이
 * 이 스토어를 버스 삼아 자신의 핸들러를 올리고, Page 가 합쳐서 등록한다.
 * ([1101] 품목그룹관리와 동일한 패턴 — onClick 시점에 getState() 로 읽어
 * 오래된 클로저가 생기지 않는다)
 */
type PanelRibbon = {
  add: () => void;
  save: () => void | Promise<void>;
  /** 저장 중 — 리본 저장 비활성화 판단 */
  isSaving: boolean;
  /** 저장되지 않은 변경 여부 — 리본 저장 활성화 판단 */
  isDirty: boolean;
  /** 추가 가능 여부 (예: 중분류는 대분류 선택 시에만) */
  canAdd: boolean;
  /** 저장 안 한 새 행을 화면에서 뺀다 — 삭제 API 가 없어 저장된 행은 지울 수 없다 */
  remove: () => void;
  /** 고른 행이 저장 안 한 새 행인지 — 리본 삭제 · 행삭제 활성화 판단 */
  canRemove: boolean;
};

type SystemClassificationRibbonStore = {
  /** 대분류(Master) 패널이 등록한 리본 동작 */
  majorRibbon: PanelRibbon | null;
  setMajorRibbon: (r: PanelRibbon | null) => void;
  /** 중분류(Detail) 패널이 등록한 리본 동작 */
  middleRibbon: PanelRibbon | null;
  setMiddleRibbon: (r: PanelRibbon | null) => void;
};

export const useSystemClassificationRibbon =
  create<SystemClassificationRibbonStore>((set) => ({
    majorRibbon: null,
    setMajorRibbon: (majorRibbon) => set({ majorRibbon }),
    middleRibbon: null,
    setMiddleRibbon: (middleRibbon) => set({ middleRibbon }),
  }));
