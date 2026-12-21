import { apiClient } from "@/shared/lib";
import type {
  CdRoutListItem,
  CdRoutUpdatePayload,
  CdRoutWritePayload,
  CdRoutWriteResponse,
} from "./types";

const ROUT_PATH = "/cd/rout";

function unwrapList(body: unknown): CdRoutListItem[] {
  if (Array.isArray(body)) {
    return body as CdRoutListItem[];
  }
  if (
    body &&
    typeof body === "object" &&
    "data" in body &&
    Array.isArray((body as { data: unknown }).data)
  ) {
    return (body as { data: CdRoutListItem[] }).data;
  }
  return [];
}

export const getRoutList = async (): Promise<CdRoutListItem[]> => {
  const response = await apiClient.get<unknown>(ROUT_PATH);
  return unwrapList(response.data);
};

export const postRout = async (
  payload: CdRoutWritePayload,
): Promise<CdRoutWriteResponse> => {
  const response = await apiClient.post<CdRoutWriteResponse>(ROUT_PATH, payload);
  return response.data;
};

export const putRout = async (
  payload: CdRoutUpdatePayload,
): Promise<CdRoutWriteResponse> => {
  const response = await apiClient.put<CdRoutWriteResponse>(ROUT_PATH, payload);
  return response.data;
};

/** `DELETE /cd/rout/{rout_cd}` — `docs/basic-code.md` (Rout delete) */
export const deleteRout = async (routCd: string): Promise<unknown> => {
  const response = await apiClient.delete(
    `${ROUT_PATH}/${encodeURIComponent(routCd)}`,
  );
  return response.data;
};
