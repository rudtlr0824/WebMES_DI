import { apiClient } from "@/shared/lib";
import type { JbHistoryItem, JbHistoryParams } from "./types";

const JB_HISTORY = "/man/jb/history";

/** 응답 봉투가 `{rtnCd, rtnMsg, data: [...]}` 라 목록만 꺼낸다 */
function unwrapList(body: unknown): JbHistoryItem[] {
  if (Array.isArray(body)) return body as JbHistoryItem[];
  if (!body || typeof body !== "object") return [];
  const rec = body as { data?: unknown; items?: unknown };
  if (Array.isArray(rec.data)) return rec.data as JbHistoryItem[];
  if (Array.isArray(rec.items)) return rec.items as JbHistoryItem[];
  return [];
}

export const getJbHistory = async (
  params: JbHistoryParams,
): Promise<JbHistoryItem[]> => {
  const query: Record<string, string> = {
    fmDt: params.fmDt,
    toDt: params.toDt,
  };
  // 빈 검색어는 보내지 않는다 — 전체 목록
  if (params.search?.trim()) query.search = params.search.trim();
  const response = await apiClient.get<unknown>(JB_HISTORY, { params: query });
  return unwrapList(response.data);
};
