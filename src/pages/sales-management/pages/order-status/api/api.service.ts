import { apiClient } from "@/shared/lib";
import type { SlResultListItem, SlResultListParams } from "./types";

const RESULT_LIST = "/sal/sl/result/list";

/** 사업장 — [1301] 수주등록과 같은 본사(100). 백엔드 재검증 예시도 `area_cd=100` */
export const SL_RESULT_AREA_CD = "100";

/** 응답 봉투가 `{items: [...]}` 라 목록만 꺼낸다 */
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const rec = body as { items?: unknown; data?: unknown };
  if (Array.isArray(rec.items)) return rec.items as T[];
  if (Array.isArray(rec.data)) return rec.data as T[];
  return [];
}

/**
 * 수주현황 — 기간 안의 수주 품목 목록.
 * 2026-10-15 백엔드 수정으로 39초 → 1초 안팎, 공급가·부가세·합계의 null 도 채워졌다
 * (Notion `[Back] 백엔드 확인 요청 정리 (2026-10-15)`).
 */
export const getSlResultList = async (
  params: SlResultListParams,
): Promise<SlResultListItem[]> => {
  const response = await apiClient.get<unknown>(RESULT_LIST, { params });
  return unwrapList<SlResultListItem>(response.data);
};
