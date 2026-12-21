import { apiClient } from "@/shared/lib";
import type {
  LotStockDetailItem,
  LotStockDetailParams,
  LotStockListItem,
  LotStockListParams,
  LotStockMastItem,
} from "./types";

const LOT_STOCK_MAST = "/inaud/lot/stock/mast";
const LOT_STOCK_LIST = "/inaud/lot/stock/list";
const LOT_STOCK_DETAIL = "/inaud/lot/stock/list/detail";

/** 응답 봉투가 `{rtnCd, rtnMsg, data}` 라 목록만 꺼낸다 */
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const data = (body as { data?: unknown }).data;
  return Array.isArray(data) ? (data as T[]) : [];
}

export const getLotStockMast = async (): Promise<LotStockMastItem[]> => {
  const response = await apiClient.get<unknown>(LOT_STOCK_MAST);
  return unwrapList<LotStockMastItem>(response.data);
};

export const getLotStockList = async (
  params: LotStockListParams,
): Promise<LotStockListItem[]> => {
  const response = await apiClient.get<unknown>(LOT_STOCK_LIST, { params });
  return unwrapList<LotStockListItem>(response.data);
};

export const getLotStockDetail = async (
  params: LotStockDetailParams,
): Promise<LotStockDetailItem[]> => {
  const response = await apiClient.get<unknown>(LOT_STOCK_DETAIL, { params });
  return unwrapList<LotStockDetailItem>(response.data);
};
