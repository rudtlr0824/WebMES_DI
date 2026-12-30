import { apiClient } from "@/shared/lib";
import type {
  CltBilDeleteRequest,
  CltBilDetail,
  CltBilInsertRequest,
  CltBilListItem,
  CltBilListParams,
  CltBilMstItem,
  CltBilMstListParams,
  CltBilSaveResponse,
  CltBilUpdateRequest,
  CltStatusCoMonthItem,
  CltStatusHistoryItem,
  CltStatusOrderItem,
  CltStatusParams,
  CltStatusSummary,
} from "./types";

/** 이 API 들은 다른 목록과 달리 `rtnCd` · `data` 없이 `{ items }` 로 온다 */
type ItemsResponse<T> = { items?: T[] };

export const getCltBilMstList = async (
  params: CltBilMstListParams,
): Promise<CltBilMstItem[]> => {
  const response = await apiClient.get<ItemsResponse<CltBilMstItem>>(
    "/di/collections/bil/mst/list",
    { params },
  );
  return response.data.items ?? [];
};

export const getCltBilList = async (
  params: CltBilListParams,
): Promise<CltBilListItem[]> => {
  const response = await apiClient.get<ItemsResponse<CltBilListItem>>(
    "/di/collections/bil/list",
    { params },
  );
  return response.data.items ?? [];
};

export const getCltBilDetail = async (
  cltBilNo: string,
  areaCd: string,
): Promise<CltBilDetail> => {
  const response = await apiClient.get<CltBilDetail>(
    `/di/collections/bil/detail/${encodeURIComponent(cltBilNo)}`,
    { params: { areaCd } },
  );
  return response.data;
};

export const insertCltBil = async (
  body: CltBilInsertRequest,
): Promise<CltBilSaveResponse> => {
  const response = await apiClient.post<CltBilSaveResponse>(
    "/di/collections/bil/insert",
    body,
  );
  return response.data;
};

export const updateCltBil = async (
  body: CltBilUpdateRequest,
): Promise<CltBilSaveResponse> => {
  const response = await apiClient.put<CltBilSaveResponse>(
    "/di/collections/bil/update",
    body,
  );
  return response.data;
};

export const deleteCltBil = async (body: CltBilDeleteRequest) => {
  const response = await apiClient.delete("/di/collections/bil/delete", { data: body });
  return response.data;
};

/* ---------- [1305] 수금현황 ---------- */

/** 비운 조건(전체)은 보내지 않는다 */
const statusParams = ({ ym, coNo, areaCd }: CltStatusParams) => ({
  ym,
  ...(coNo ? { coNo } : {}),
  ...(areaCd ? { areaCd } : {}),
});

export const getCltStatusSummary = async (
  params: CltStatusParams,
): Promise<CltStatusSummary> => {
  const response = await apiClient.get<CltStatusSummary>("/di/collections/status/summary", {
    params: statusParams(params),
  });
  return response.data;
};

export const getCltStatusCoMonthList = async (
  params: CltStatusParams,
): Promise<CltStatusCoMonthItem[]> => {
  const response = await apiClient.get<ItemsResponse<CltStatusCoMonthItem>>(
    "/di/collections/status/co/month/list",
    { params: statusParams(params) },
  );
  return response.data.items ?? [];
};

/** 수주별 채권현황 — 수금상태는 전체(A) */
export const getCltStatusOrderList = async (
  params: CltStatusParams,
): Promise<CltStatusOrderItem[]> => {
  const response = await apiClient.get<ItemsResponse<CltStatusOrderItem>>(
    "/di/collections/status/list",
    { params: { ...statusParams(params), cltSt: "A" } },
  );
  return response.data.items ?? [];
};

/** 수금이력 — ym 을 주면 그 달 말일까지의 이력 */
export const getCltStatusHistory = async (
  slRlseNo: string,
  ym: string,
): Promise<CltStatusHistoryItem[]> => {
  const response = await apiClient.get<ItemsResponse<CltStatusHistoryItem>>(
    `/di/collections/status/history/${encodeURIComponent(slRlseNo)}`,
    { params: { ym } },
  );
  return response.data.items ?? [];
};
