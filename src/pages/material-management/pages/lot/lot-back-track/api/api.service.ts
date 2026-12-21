import { apiClient } from "@/shared/lib";
import type {
  LotBackTrackItem,
  LotBackTrackLotListItem,
  LotBackTrackLotListParams,
  LotBackTrackUseListItem,
  LotBackTrackUseListParams,
} from "./types";

const BACK_TRACK = "/inaud/lot/back-track";
const BACK_TRACK_LOT_LIST = "/inaud/lot/back-track/lot/list";
const BACK_TRACK_USE_LIST = "/inaud/lot/back-track/use/list";

/** 응답 봉투가 `{rtnCd, rtnMsg, data}` 라 목록만 꺼낸다 */
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const data = (body as { data?: unknown }).data;
  return Array.isArray(data) ? (data as T[]) : [];
}

export const getBackTrackItems = async (): Promise<LotBackTrackItem[]> => {
  const response = await apiClient.get<unknown>(BACK_TRACK);
  return unwrapList<LotBackTrackItem>(response.data);
};

export const getBackTrackLotList = async (
  params: LotBackTrackLotListParams,
): Promise<LotBackTrackLotListItem[]> => {
  const response = await apiClient.get<unknown>(BACK_TRACK_LOT_LIST, {
    params,
  });
  return unwrapList<LotBackTrackLotListItem>(response.data);
};

export const getBackTrackUseList = async (
  params: LotBackTrackUseListParams,
): Promise<LotBackTrackUseListItem[]> => {
  const response = await apiClient.get<unknown>(BACK_TRACK_USE_LIST, {
    params,
  });
  return unwrapList<LotBackTrackUseListItem>(response.data);
};
