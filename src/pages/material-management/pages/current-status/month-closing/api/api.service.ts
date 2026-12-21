import { apiClient } from "@/shared/lib";
import type {
  MonthClosingListItem,
  MonthClosingListParams,
  MonthClosingRequest,
  MonthClosingResponse,
} from "./types";

const MONTH_CLOSING_LIST = "/inaud/month-closing/list";
const MONTH_CLOSING = "/inaud/stock/month-closing";

/** 조회 응답 봉투가 `{rtnCd, rtnMsg, data}` 라 목록만 꺼낸다 */
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const data = (body as { data?: unknown }).data;
  return Array.isArray(data) ? (data as T[]) : [];
}

export const getMonthClosingList = async (
  params: MonthClosingListParams,
): Promise<MonthClosingListItem[]> => {
  const response = await apiClient.get<unknown>(MONTH_CLOSING_LIST, { params });
  return unwrapList<MonthClosingListItem>(response.data);
};

/** 마감처리 — 봉투 없이 프로시저 결과가 그대로 온다 */
export const postMonthClosing = async (
  body: MonthClosingRequest,
): Promise<MonthClosingResponse> => {
  const response = await apiClient.post<MonthClosingResponse>(
    MONTH_CLOSING,
    body,
  );
  return response.data;
};
