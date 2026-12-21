import { create } from "zustand";

/**
 * 패널이 공통 리본에 노출하는 동작 묶음.
 * 리본은 전역 1개뿐이라 대분류(Master)·중분류(Detail) 두 패널이
 * 이 스토어를 버스 삼아 자신의 핸들러를 올리고, Page 가 합쳐서 등록한다.
 * onClick 시점에 getState() 로 읽으므로 오래된 클로저가 생기지 않는다.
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
};

type ProductGroupManagementStore = {
  /** 검색어 (대분류 코드/설명 클라이언트 필터) */
  search: string;
  setSearch: (s: string) => void;
  /** 조회 클릭 횟수 — 변경 시 대분류 재조회 트리거 */
  queryTick: number;
  triggerQuery: () => void;
  /** 선택된 대분류 코드 (itmGrpCd) → 중분류 조회 */
  selectedMajorCode: string;
  /** 선택된 대분류의 그룹구분 (itmGrpClssCd) → 중분류 저장 시 사용 */
  selectedMajorClss: string;
  selectMajor: (code: string, clss: string) => void;
  /** 대분류(Master) 패널이 등록한 리본 동작 */
  masterRibbon: PanelRibbon | null;
  setMasterRibbon: (r: PanelRibbon | null) => void;
  /** 중분류(Detail) 패널이 등록한 리본 동작 */
  detailRibbon: PanelRibbon | null;
  setDetailRibbon: (r: PanelRibbon | null) => void;
};

export const useProductGroupManagementStore =
  create<ProductGroupManagementStore>((set) => ({
    search: "",
    setSearch: (search) => set({ search }),
    queryTick: 0,
    triggerQuery: () => set((s) => ({ queryTick: s.queryTick + 1 })),
    selectedMajorCode: "",
    selectedMajorClss: "",
    selectMajor: (code, clss) =>
      set({ selectedMajorCode: code, selectedMajorClss: clss }),
    masterRibbon: null,
    setMasterRibbon: (masterRibbon) => set({ masterRibbon }),
    detailRibbon: null,
    setDetailRibbon: (detailRibbon) => set({ detailRibbon }),
  }));
