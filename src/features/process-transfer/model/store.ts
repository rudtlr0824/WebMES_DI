import { create } from "zustand";

export interface RoutItem {
  rn: number;
  routCd: string;
  routNm: string;
  locCd: string;
}

export interface MappingItem {
  rn: number;
  rout_cd: string;
  rout_nm: string;
  prod_clss_nm: string;
  loc_cd: string;
}

const checkDirty = (
  initialMappings: MappingItem[],
  currentMappings: MappingItem[],
) => {
  if (initialMappings.length !== currentMappings.length) {
    return true;
  }

  const initialIds = initialMappings.map((x) => x.rout_cd);
  const currentIds = currentMappings.map((x) => x.rout_cd);

  return JSON.stringify(initialIds) !== JSON.stringify(currentIds);
};

interface ProductMasterStore {
  processTypes: RoutItem[];
  mappings: MappingItem[];

  initialMappings: MappingItem[];

  selectedProcessType: RoutItem | null;
  selectedMapping: MappingItem | null;

  productionKind: string;

  isDirty: boolean;

  setProcessTypes: (items: RoutItem[]) => void;
  setMappings: (items: MappingItem[]) => void;

  setSelectedProcessType: (item: RoutItem | null) => void;
  setSelectedMapping: (item: MappingItem | null) => void;

  setProductionKind: (value: string) => void;

  moveRight: () => void;
  moveLeft: () => void;
  reorderMapping: (fromIndex: number, toIndex: number) => void;

  /** 저장 성공 후 현재 상태를 원본으로 확정 (isDirty=false) */
  commitSaved: () => void;
}

export const useMappingRowStore =
  create<ProductMasterStore>((set, get) => ({
    processTypes: [],
    mappings: [],

    initialMappings: [],

    selectedProcessType: null,
    selectedMapping: null,

    productionKind: "사내제작",

    isDirty: false,

    // 제품(품번)을 바꾸면 항상 다시 로드되도록 — 이전 length>0 가드는 품번 전환 시 갱신을 막았음
    setProcessTypes: (items) =>
      set({
        processTypes: items,
      }),

    setMappings: (items) =>
      set({
        mappings: items,
        initialMappings: items,
        isDirty: false,
        selectedMapping: null,
        selectedProcessType: null,
      }),

    setSelectedProcessType: (item) =>
      set({
        selectedProcessType: item,
      }),

    setSelectedMapping: (item) =>
      set({
        selectedMapping: item,
      }),

    setProductionKind: (value) =>
      set({
        productionKind: value,
      }),

    moveRight: () => {
      const {
        selectedProcessType,
        processTypes,
        mappings,
        productionKind,
        initialMappings,
      } = get();

      if (!selectedProcessType) return;

      const newMapping: MappingItem = {
        rn: mappings.length + 1,
        rout_cd: selectedProcessType.routCd,
        rout_nm: selectedProcessType.routNm,
        prod_clss_nm: productionKind,
        loc_cd: selectedProcessType.locCd,
      };

      const nextMappings = [...mappings, newMapping];

      const nextProcessTypes = processTypes.filter(
        (x) => x.routCd !== selectedProcessType.routCd,
      );

      set({
        processTypes: nextProcessTypes,
        mappings: nextMappings,

        selectedProcessType: null,
        selectedMapping: newMapping,

        isDirty: checkDirty(
          initialMappings,
          nextMappings,
        ),
      });
    },

    moveLeft: () => {
      const {
        selectedMapping,
        processTypes,
        mappings,
        initialMappings,
      } = get();

      if (!selectedMapping) return;

      const restoredProcess: RoutItem = {
        rn: processTypes.length + 1,
        routCd: selectedMapping.rout_cd,
        routNm: selectedMapping.rout_nm,
        locCd: selectedMapping.loc_cd,
      };

      const nextProcessTypes = [
        ...processTypes,
        restoredProcess,
      ];

      const nextMappings = mappings.filter(
        (x) => x.rout_cd !== selectedMapping.rout_cd,
      );

      set({
        processTypes: nextProcessTypes,
        mappings: nextMappings,

        selectedProcessType: restoredProcess,
        selectedMapping: null,

        isDirty: checkDirty(
          initialMappings,
          nextMappings,
        ),
      });
    },

    // VER.3 D-1: 행 drag&drop 순서 변경
    reorderMapping: (fromIndex, toIndex) => {
      const { mappings, initialMappings } = get();

      if (fromIndex === toIndex) return;
      if (fromIndex < 0 || fromIndex >= mappings.length) return;
      if (toIndex < 0 || toIndex >= mappings.length) return;

      const reordered = [...mappings];
      const [moved] = reordered.splice(fromIndex, 1);
      reordered.splice(toIndex, 0, moved);

      const nextMappings = reordered.map((item, index) => ({
        ...item,
        rn: index + 1,
      }));

      set({
        mappings: nextMappings,
        selectedMapping: nextMappings[toIndex],
        isDirty: checkDirty(initialMappings, nextMappings),
      });
    },

    commitSaved: () =>
      set((state) => ({
        initialMappings: state.mappings,
        isDirty: false,
      })),
  }));
