import { apiClient } from "@/shared/lib";
import type {
  IgfInsertBody,
  IgfListItem,
  IgfUpdateBody,
  MrpListItem,
  WorkOrderItem,
  WorkOrderListResponse,
} from "./types";

// Khasan 2026-10-21 (검수3 #5): 예전 `/man/per/prod/list` 는 한 달 기간에도 97 초가 걸려
// 30 초 제한에 끊겼고 작업지시 콤보가 비어 있었다. 같은 149 건을 0.8 초에 주는 전용 API
const WORK_ORDER_LIST = "/man/prod-call/list";
const IGF_BASE = "/inaud/igf";
const MRP_LIST = "/inaud/mrp/list";

/** 응답 봉투가 `{rtnCd, rtnMsg, data}` 라 목록만 꺼낸다 */
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const data = (body as { data?: unknown }).data;
  return Array.isArray(data) ? (data as T[]) : [];
}

/**
 * 조회단 — 기간 안의 작업지시.
 * 스웨거는 `{items, count}` 로 적혀 있으나 다른 엔드포인트처럼
 * `{rtnCd, rtnMsg, data}` 로 감싸 오는 경우가 있어 세 가지를 모두 받는다.
 */
export const getWorkOrderList = async (params: {
  fm_dt: string;
  to_dt: string;
}): Promise<WorkOrderItem[]> => {
  const response = await apiClient.get<unknown>(WORK_ORDER_LIST, { params });
  const body = response.data as WorkOrderListResponse & { data?: unknown };
  if (Array.isArray(body)) return body as WorkOrderItem[];
  if (Array.isArray(body?.items)) return body.items;
  const data = body?.data;
  if (Array.isArray(data)) return data as WorkOrderItem[];
  const nested = (data as WorkOrderListResponse | undefined)?.items;
  return Array.isArray(nested) ? nested : [];
};

/** 상단 — 고른 작업지시의 생산불출 내역 */
export const getIgfList = async (lotDivNo: string): Promise<IgfListItem[]> => {
  const response = await apiClient.get<unknown>(
    `${IGF_BASE}/list/${encodeURIComponent(lotDivNo)}`,
  );
  return unwrapList<IgfListItem>(response.data);
};

/** 하단 — 고른 작업지시의 BOM 소요량 */
export const getMrpList = async (params: {
  ordNo: string;
  ordSeq: number;
}): Promise<MrpListItem[]> => {
  const response = await apiClient.get<unknown>(MRP_LIST, { params });
  return unwrapList<MrpListItem>(response.data);
};

export const insertIgf = async (body: IgfInsertBody) => {
  const response = await apiClient.post(IGF_BASE, body);
  return response.data;
};

export const updateIgf = async ({
  insrlNo,
  insrlSeq,
  ...body
}: IgfUpdateBody) => {
  const response = await apiClient.put(
    `${IGF_BASE}/${encodeURIComponent(insrlNo)}/${encodeURIComponent(insrlSeq)}`,
    body,
  );
  return response.data;
};

export const deleteIgf = async ({
  insrlNo,
  insrlSeq,
}: {
  insrlNo: string;
  insrlSeq: string;
}) => {
  const response = await apiClient.delete(
    `${IGF_BASE}/${encodeURIComponent(insrlNo)}/${encodeURIComponent(insrlSeq)}`,
  );
  return response.data;
};
