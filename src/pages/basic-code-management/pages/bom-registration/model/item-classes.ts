import type { CdItemOption } from "../api/types";

/**
 * BOM 의 구성품이 될 수 있는 분류 — 원자재(M) / 부자재(B) / 반제품(W).
 *
 * 하산 2026-09-18: "리본단 분류는 전체 다 조회되어야 하고 '품목 목록' 그리드
 * 에서는 상단의 조회기준 '분류' 가져오는 것이 아닌 M/B/W 원자재, 부자재,
 * 반제품 정보를 가져와야 함".
 *
 * 즉 이 제한은 조회 조건(상단 분류)이 아니라 품목 목록의 `품번` 후보에 걸린다.
 * 상단 분류는 제품·기타·상품까지 그대로 다 보여 준다.
 */
export const BOM_ITEM_CLSS_CODES = ["M", "B", "W"] as const;

const ALLOWED = new Set<string>(BOM_ITEM_CLSS_CODES);

/** 구성품으로 쓸 수 있는 품목만 남긴다 (상단 분류와 무관) */
export function filterBomComponentItems(
  items: readonly CdItemOption[] | undefined,
): CdItemOption[] {
  return (items ?? []).filter((item) =>
    ALLOWED.has(String(item.itmGrpClssCd ?? "").trim().toUpperCase()),
  );
}
