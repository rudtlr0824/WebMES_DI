import { apiClient } from "@/shared/lib";
import type {
  LotPreTrackItem,
  LotPreTrackLotListItem,
  LotPreTrackLotListParams,
  LotPreTrackParams,
  LotPreTrackProductListItem,
  LotPreTrackProductListParams,
} from "./types";

const PRE_TRACK = "/inaud/lot/pre-track";
const PRE_TRACK_PRODUCT_LIST = "/inaud/lot/pre-track/product/list";
const PRE_TRACK_LOT_LIST = "/inaud/lot/pre-track/lot/list";

/** 응답 봉투가 `{rtnCd, rtnMsg, data}` 라 목록만 꺼낸다 */
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const data = (body as { data?: unknown }).data;
  return Array.isArray(data) ? (data as T[]) : [];
}

export const getPreTrackOrders = async (
  params: LotPreTrackParams,
): Promise<LotPreTrackItem[]> => {
  const response = await apiClient.get<unknown>(PRE_TRACK, { params });
  return unwrapList<LotPreTrackItem>(response.data);
};

export const getPreTrackProductList = async (
  params: LotPreTrackProductListParams,
): Promise<LotPreTrackProductListItem[]> => {
  const response = await apiClient.get<unknown>(PRE_TRACK_PRODUCT_LIST, {
    params,
  });
  return unwrapList<LotPreTrackProductListItem>(response.data);
};

export const getPreTrackLotList = async (
  params: LotPreTrackLotListParams,
): Promise<LotPreTrackLotListItem[]> => {
  const response = await apiClient.get<unknown>(PRE_TRACK_LOT_LIST, { params });
  return unwrapList<LotPreTrackLotListItem>(response.data);
};
