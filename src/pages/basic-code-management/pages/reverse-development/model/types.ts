export type Reverse = {
  /** 그리드 키 — 전개 방식과 품번을 묶어 만든다 */
  id: string;
  order: string;
  topPartNumber: string;
  level: number;
  subPartNumber: string;
  subProductName: string;
  standard: string;
  configQuantity: number;
  totalQuantity: number | null;
};

export type ReverseFilterValues = {
  category: string;
  item: string;
  baseQty: string;
  forwardAll: boolean;
  reverseAll: boolean;
  singleLevel: boolean;
  multiLevel: boolean;
  /** 조회단 `검색` — 전개 결과를 품번 · 품명 · 규격으로 거른다 (검수3 #66) */
  search: string;
};
