import { create } from "zustand";

type BomRegistrationStore = {
  /** 선택된 분류 코드 */
  clssCd: string;
  /** 선택된 상위품번 (조회 전) */
  assyCd: string;
  /** 선택된 상위품번의 품명 */
  assyNm: string;
  /** 선택된 상위품번의 규격 */
  assySzNm: string;
  /** 조회 버튼 클릭 시 commit 되는 상위품번 → 다단계 BOM 조회 */
  queriedAssyCd: string;
  /** 다단계 BOM 에서 클릭한 행의 품번(cmpoCd) → 품목 목록 조회 */
  selectedDtlAssyCd: string;
  /** 조회단 `검색` 칸에 친 글자 — `검색` · Enter 에서 searchText 로 넘어간다 */
  searchDraft: string;
  /** 다단계 BOM 을 거르는 검색어 (검수3 #66) */
  searchText: string;

  setClss: (clssCd: string) => void;
  setAssy: (assyCd: string, assyNm: string, assySzNm: string) => void;
  commitQuery: () => void;
  setSelectedDtl: (cmpoCd: string) => void;
  /** 칸을 비우면 그 자리에서 전체로 되돌린다 — 다른 화면의 검색과 같다 */
  setSearchDraft: (text: string) => void;
};

export const useBomRegistrationStore = create<BomRegistrationStore>(
  (set, get) => ({
    clssCd: "",
    assyCd: "",
    assyNm: "",
    assySzNm: "",
    queriedAssyCd: "",
    selectedDtlAssyCd: "",
    searchDraft: "",
    searchText: "",

    // 분류 변경 시 하위 선택값 초기화
    setClss: (clssCd) =>
      set({ clssCd, assyCd: "", assyNm: "", assySzNm: "" }),

    setAssy: (assyCd, assyNm, assySzNm) => set({ assyCd, assyNm, assySzNm }),

    // 조회: 선택한 상위품번 · 검색어를 commit, 이전 품목 목록 선택 초기화
    commitQuery: () =>
      set({
        queriedAssyCd: get().assyCd,
        selectedDtlAssyCd: "",
        searchText: get().searchDraft,
      }),

    setSelectedDtl: (cmpoCd) => set({ selectedDtlAssyCd: cmpoCd }),

    setSearchDraft: (text) =>
      set(text === "" ? { searchDraft: "", searchText: "" } : { searchDraft: text }),
  }),
);
