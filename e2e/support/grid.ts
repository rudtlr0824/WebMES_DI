import type { Locator } from "@playwright/test";

/**
 * 그리드의 데이터 행. 고정(fixed) 컬럼이 있으면 DevExtreme 가 행을 표를 두 벌로 그리므로
 * 고정 쪽 표는 뺀다 — 안 빼면 행 수가 두 배로 센다
 */
export const dataRows = (grid: Locator) =>
  grid.locator(
    ".dx-datagrid-rowsview .dx-datagrid-content:not(.dx-datagrid-content-fixed) tr.dx-data-row",
  );

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** 머리글 이름으로 찾은 칸 — 컬럼 순서가 바뀌어도 테스트를 고치지 않게 */
export async function cellOf(grid: Locator, row: Locator, caption: string): Promise<Locator> {
  const header = grid
    .locator(".dx-datagrid-headers td[role=columnheader]")
    .filter({ hasText: new RegExp(`^\\s*${escapeRegExp(caption)}\\s*$`) })
    .first();
  const index = await header.getAttribute("aria-colindex");
  if (!index) throw new Error(`머리글 "${caption}" 를 찾지 못했습니다`);
  return row.locator(`td[aria-colindex="${index}"]`);
}

/** 조회단(리본) 검색 칸 · 검색 버튼 — features/filter/ui/FilterGroup.tsx */
export const ribbonSearch = (scope: Locator) => ({
  input: scope.locator(".filter__search input.dx-texteditor-input"),
  clear: scope.locator(".filter__search .dx-clear-button-area"),
  button: scope.locator(".filter__search-btn"),
});
