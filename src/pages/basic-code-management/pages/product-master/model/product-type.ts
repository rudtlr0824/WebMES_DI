/**
 * 제품마스터가 다루는 분류 — 제품(G)·반제품(W). 조회 조건 "전체" 는 이 둘이다.
 * (2026-09-10 "조회조건에 구분(제품/반제품) 추가 필요", 반제품 = W 는 09-28 확인)
 */
export const PRODUCT_TYPE_CODES = ["G", "W"] as const;

export type ProductTypeCode = (typeof PRODUCT_TYPE_CODES)[number];

/** 시스템분류코드(L-001)에 이름이 없을 때 쓰는 기본 이름 */
export const PRODUCT_TYPE_FALLBACK_NAMES: Record<ProductTypeCode, string> = {
  G: "제품",
  W: "반제품",
};
