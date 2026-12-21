import { apiClient } from "@/shared/lib";
import type {
  InaudStkDtlListItem,
  InaudStkDtlListParams,
  InaudStkListItem,
  InaudStkListParams,
  InaudStkLocListItem,
  InaudStkLocListParams,
} from "./types";

const STOCK_LIST = "/inaud/stock/list";
const STOCK_DTL_LIST = "/inaud/stock/detail/list";
const STOCK_LOC_LIST = "/inaud/stock/location/list";

/** 응답 봉투가 `{rtnCd, rtnMsg, data}` 라 목록만 꺼낸다 */
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const data = (body as { data?: unknown }).data;
  return Array.isArray(data) ? (data as T[]) : [];
}

/** 빈 문자열을 그대로 보내면 422 가 나는 파라미터가 있어 값이 있는 것만 추린다 */
function compact<T extends object>(params: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== "",
    ),
  ) as Partial<T>;
}

export const getStockList = async (
  params: InaudStkListParams,
): Promise<InaudStkListItem[]> => {
  const response = await apiClient.get<unknown>(STOCK_LIST, {
    params: compact(params),
  });
  return unwrapList<InaudStkListItem>(response.data);
};

export const getStockDtlList = async (
  params: InaudStkDtlListParams,
): Promise<InaudStkDtlListItem[]> => {
  const response = await apiClient.get<unknown>(STOCK_DTL_LIST, {
    params: compact(params),
  });
  return unwrapList<InaudStkDtlListItem>(response.data);
};

export const getStockLocList = async (
  params: InaudStkLocListParams,
): Promise<InaudStkLocListItem[]> => {
  const response = await apiClient.get<unknown>(STOCK_LOC_LIST, { params });
  return unwrapList<InaudStkLocListItem>(response.data);
};
