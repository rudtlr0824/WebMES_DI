import { apiClient } from "@/shared/lib";
import type { CdEqListItem, EqWritePayload } from "./types";

const EQ_PATH = "/cd/eq";

function unwrapList(body: unknown): CdEqListItem[] {
  if (Array.isArray(body)) {
    return body as CdEqListItem[];
  }
  if (
    body &&
    typeof body === "object" &&
    "data" in body &&
    Array.isArray((body as { data: unknown }).data)
  ) {
    return (body as { data: CdEqListItem[] }).data;
  }
  return [];
}

export const getEqList = async (): Promise<CdEqListItem[]> => {
  const response = await apiClient.get<unknown>(EQ_PATH);
  return unwrapList(response.data);
};

export const postEq = async (payload: EqWritePayload): Promise<unknown> => {
  const response = await apiClient.post(EQ_PATH, payload);
  return response.data;
};

export const putEq = async (payload: EqWritePayload): Promise<unknown> => {
  const response = await apiClient.put(EQ_PATH, payload);
  return response.data;
};

export const deleteEq = async (prodEqNo: string): Promise<unknown> => {
  const response = await apiClient.delete(
    `${EQ_PATH}/${encodeURIComponent(prodEqNo)}`,
  );
  return response.data;
};
