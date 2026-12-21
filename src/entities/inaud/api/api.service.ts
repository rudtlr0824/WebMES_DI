import { apiClient } from "@/shared/lib";
import type {
  InaudDtlDeleteBody,
  InaudDtlInsertBody,
  InaudDtlListItem,
  InaudDtlUpdateBody,
  InaudMastDeleteBody,
  InaudMastInsertBody,
  InaudMastListItem,
  InaudMastListParams,
  InaudMastUpdateBody,
  InaudTmpHistoryItem,
  InaudTmpHistoryParams,
} from "./types";

const MAST_LIST = "/inaud/mast/list";
const DTL_LIST = "/inaud/dtl/list";
const DTL_BASE = "/inaud/dtl";
const MAST_BASE = "/inaud/mast";
const TMP_HISTORY = "/inaud/tmp/history";

/** 응답 봉투가 `{rtnCd, rtnMsg, data}` 라 목록만 꺼낸다 */
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const data = (body as { data?: unknown }).data;
  return Array.isArray(data) ? (data as T[]) : [];
}

export const getInaudMastList = async (
  params: InaudMastListParams,
): Promise<InaudMastListItem[]> => {
  const response = await apiClient.get<unknown>(MAST_LIST, { params });
  return unwrapList<InaudMastListItem>(response.data);
};

export const getInaudDtlList = async (
  insrlNo: string,
): Promise<InaudDtlListItem[]> => {
  const response = await apiClient.get<unknown>(DTL_LIST, {
    params: { insrlNo },
  });
  return unwrapList<InaudDtlListItem>(response.data);
};

export const insertInaudDtl = async (body: InaudDtlInsertBody) => {
  const response = await apiClient.post(`${DTL_BASE}/insert`, body);
  return response.data;
};

export const updateInaudDtl = async (body: InaudDtlUpdateBody) => {
  const response = await apiClient.put(`${DTL_BASE}/update`, body);
  return response.data;
};

export const deleteInaudDtl = async (body: InaudDtlDeleteBody) => {
  const response = await apiClient.delete(`${DTL_BASE}/delete`, { data: body });
  return response.data;
};

export const insertInaudMast = async (body: InaudMastInsertBody) => {
  const response = await apiClient.post(`${MAST_BASE}/insert`, body);
  return response.data;
};

export const updateInaudMast = async (body: InaudMastUpdateBody) => {
  const response = await apiClient.put(`${MAST_BASE}/update`, body);
  return response.data;
};

export const deleteInaudMast = async (body: InaudMastDeleteBody) => {
  const response = await apiClient.delete(`${MAST_BASE}/delete`, {
    data: body,
  });
  return response.data;
};

/** 가입고 내역 — 기간으로만 부른다 (거래처는 화면에서 거른다) */
export const getInaudTmpHistory = async (
  params: InaudTmpHistoryParams,
): Promise<InaudTmpHistoryItem[]> => {
  const response = await apiClient.get<unknown>(TMP_HISTORY, { params });
  return unwrapList<InaudTmpHistoryItem>(response.data);
};
