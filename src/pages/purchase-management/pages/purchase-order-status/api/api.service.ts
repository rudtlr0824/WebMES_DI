import { apiClient } from "@/shared/lib";
import type { PurOrdResultListItem, PurOrdResultListParams } from "./types";

const RESULT_LIST = "/pur/ord/result/list";

/** 응답 봉투가 `{items: [...]}` 라 목록만 꺼낸다 */
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const rec = body as { items?: unknown; data?: unknown };
  if (Array.isArray(rec.items)) return rec.items as T[];
  if (Array.isArray(rec.data)) return rec.data as T[];
  return [];
}

export const getPurOrdResultList = async (
  params: PurOrdResultListParams,
): Promise<PurOrdResultListItem[]> => {
  const response = await apiClient.get<unknown>(RESULT_LIST, { params });
  return unwrapList<PurOrdResultListItem>(response.data);
};
