import { apiClient } from "@/shared/lib";
import type { CoListItem, CoWritePayload } from "./types";

const CO_PATH = "/cd/co";

function unwrapList(body: unknown): CoListItem[] {
  if (Array.isArray(body)) return body as CoListItem[];
  if (body && typeof body === "object") {
    const rec = body as Record<string, unknown>;
    if (Array.isArray(rec.data)) return rec.data as CoListItem[];
    if (Array.isArray(rec.items)) return rec.items as CoListItem[];
  }
  return [];
}

/** GET `/cd/co` — 거래처 목록 */
export const getCoList = async (coNo?: string): Promise<CoListItem[]> => {
  const response = await apiClient.get<unknown>(CO_PATH, {
    params: coNo?.trim() ? { co_no: coNo.trim() } : undefined,
  });
  return unwrapList(response.data);
};

export const postCo = async (payload: CoWritePayload): Promise<unknown> => {
  const response = await apiClient.post(CO_PATH, payload);
  return response.data;
};

export const putCo = async (payload: CoWritePayload): Promise<unknown> => {
  const response = await apiClient.put(CO_PATH, payload);
  return response.data;
};
