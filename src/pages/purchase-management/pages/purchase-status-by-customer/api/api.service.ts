import { apiClient } from "@/shared/lib";
import type {
  CoCallItem,
  PurCoStatusListItem,
  PurCoStatusListParams,
} from "./types";

const CO_STATUS_LIST = "/pur/co/status/list";
const CO_CALL = "/cd/co-call";

/** 응답 봉투가 `{items: [...]}` 라 목록만 꺼낸다 */
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const rec = body as { items?: unknown; data?: unknown };
  if (Array.isArray(rec.items)) return rec.items as T[];
  if (Array.isArray(rec.data)) return rec.data as T[];
  return [];
}

export const getPurCoStatusList = async (
  params: PurCoStatusListParams,
): Promise<PurCoStatusListItem[]> => {
  const response = await apiClient.get<unknown>(CO_STATUS_LIST, { params });
  return unwrapList<PurCoStatusListItem>(response.data);
};

/** 필터의 `거래처` 목록 — 조회 결과가 아니라 이 API 가 정답 (유진선 2026-08-19) */
export const getCoCallList = async (): Promise<CoCallItem[]> => {
  const response = await apiClient.get<unknown>(CO_CALL);
  return unwrapList<CoCallItem>(response.data);
};
