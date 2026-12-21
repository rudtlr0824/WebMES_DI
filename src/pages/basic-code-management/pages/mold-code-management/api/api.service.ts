/**
 * 금형코드관리 — `docs/basic-code.md` (GET/POST/PUT/DELETE `/cd/mold`).
 */
import { apiClient } from "@/shared/lib";
import type { MoldCode } from "../model/types";
import { moldDeleteGbn } from "./map";
import type {
  CdCoCallItem,
  CdMoldListItem,
  CdMoldUpdatePayload,
  CdMoldWritePayload,
} from "./types";

const MOLD_PATH = "/cd/mold";
const CO_CALL_PATH = "/cd/co-call";

function unwrapList<T = CdMoldListItem>(body: unknown): T[] {
  if (Array.isArray(body)) {
    return body as T[];
  }
  if (
    body &&
    typeof body === "object" &&
    "data" in body &&
    Array.isArray((body as { data: unknown }).data)
  ) {
    return (body as { data: T[] }).data;
  }
  return [];
}

export const getMoldList = async (): Promise<CdMoldListItem[]> => {
  const response = await apiClient.get<unknown>(MOLD_PATH);
  return unwrapList(response.data);
};

/** GET `/cd/co-call` — Get Company Combo List (spec: parameter `null` → filter yo‘q) */
export const getCoCallList = async (): Promise<CdCoCallItem[]> => {
  const response = await apiClient.get<unknown>(CO_CALL_PATH);
  return unwrapList<CdCoCallItem>(response.data);
};

export const postMold = async (
  payload: CdMoldWritePayload,
): Promise<unknown> => {
  const response = await apiClient.post(MOLD_PATH, payload);
  return response.data;
};

export const putMold = async (
  payload: CdMoldUpdatePayload,
): Promise<unknown> => {
  const response = await apiClient.put(MOLD_PATH, payload);
  return response.data;
};

/**
 * Avvalo Swagger: `DELETE /cd/mold` + body `{ gbn }`.
 * Body qo‘llab-quvvatlanmasa — `DELETE /cd/mold/{mold_no}/{mold_seq}`.
 */
export const deleteMold = async (row: MoldCode): Promise<unknown> => {
  const gbn = moldDeleteGbn(row);
  try {
    const response = await apiClient.delete(MOLD_PATH, { data: { gbn } });
    return response.data;
  } catch {
    const response = await apiClient.delete(
      `${MOLD_PATH}/${encodeURIComponent(row.moldNo.trim())}/${row.moldSeq}`,
    );
    return response.data;
  }
};
