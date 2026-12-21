import { apiClient } from "@/shared/lib";
import type {
  ItmRepListItem,
  ItmRepWritePayload,
  ItmRepWriteResponse,
} from "./types";

const ITEM_REP_PATH = "/cd/item-rep";

function unwrapList(body: unknown): ItmRepListItem[] {
  if (Array.isArray(body)) return body as ItmRepListItem[];
  if (body && typeof body === "object") {
    const rec = body as Record<string, unknown>;
    if (Array.isArray(rec.data)) return rec.data as ItmRepListItem[];
    if (Array.isArray(rec.items)) return rec.items as ItmRepListItem[];
  }
  return [];
}

/** GET `/cd/item-rep` — 품목군 항목 목록 */
export const getItemRepList = async (): Promise<ItmRepListItem[]> => {
  const response = await apiClient.get<unknown>(ITEM_REP_PATH);
  return unwrapList(response.data);
};

export const postItemRep = async (
  payload: ItmRepWritePayload,
): Promise<ItmRepWriteResponse> => {
  const response = await apiClient.post<ItmRepWriteResponse>(
    ITEM_REP_PATH,
    payload,
  );
  return response.data;
};

export const putItemRep = async (
  payload: ItmRepWritePayload,
): Promise<ItmRepWriteResponse> => {
  const response = await apiClient.put<ItmRepWriteResponse>(
    ITEM_REP_PATH,
    payload,
  );
  return response.data;
};

/** DELETE `/cd/item-rep/{car_tp_cd}` */
export const deleteItemRep = async (carTpCd: string): Promise<unknown> => {
  const response = await apiClient.delete(
    `${ITEM_REP_PATH}/${encodeURIComponent(carTpCd)}`,
  );
  return response.data;
};
