import { apiClient } from "@/shared/lib";
import type {
  PurMrpOrdMstListItem,
  PurMrpOrdMstListParams,
  PurOrdCoMtrlItem,
  PurOrdMtrlItem,
} from "./types";

const MRP_MST_LIST = "/pur/mrp/ord/mst/list";
const CO_MTRL = "/pur/ord/co/mtrl";
const MTRL = "/pur/ord/mtrl";

/** 응답 봉투가 `{items: [...]}` 라 목록만 꺼낸다 */
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const rec = body as { items?: unknown; data?: unknown };
  if (Array.isArray(rec.items)) return rec.items as T[];
  if (Array.isArray(rec.data)) return rec.data as T[];
  return [];
}

export const getPurMrpOrdMstList = async (
  params: PurMrpOrdMstListParams,
): Promise<PurMrpOrdMstListItem[]> => {
  const response = await apiClient.get<unknown>(MRP_MST_LIST, { params });
  return unwrapList<PurMrpOrdMstListItem>(response.data);
};

export const getPurOrdCoMtrlList = async (
  slRlseNo: string,
): Promise<PurOrdCoMtrlItem[]> => {
  const response = await apiClient.get<unknown>(
    `${CO_MTRL}/${encodeURIComponent(slRlseNo)}`,
  );
  return unwrapList<PurOrdCoMtrlItem>(response.data);
};

export const getPurOrdMtrlList = async (
  slRlseNo: string,
  coNo: string,
): Promise<PurOrdMtrlItem[]> => {
  const response = await apiClient.get<unknown>(
    `${MTRL}/${encodeURIComponent(slRlseNo)}/${encodeURIComponent(coNo)}`,
  );
  return unwrapList<PurOrdMtrlItem>(response.data);
};
