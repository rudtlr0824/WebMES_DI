import { apiClient } from "@/shared/lib";
import type { BaseResponse } from "@/shared/types/base-response";
import type {
  SysCodeListItem,
  SysCodeDetailItem,
  SysCodePayload,
  SysCodeDetailPayload,
} from "../model/types";

function normalizeArray<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (body && typeof body === "object" && "data" in body) {
    const d = (body as BaseResponse<T[]>).data;
    return Array.isArray(d) ? d : [];
  }
  return [];
}

/** GET /sys/code — Get Sys Cd List */
export const getSysCodeList = async (): Promise<SysCodeListItem[]> => {
  const response = await apiClient.get<unknown>("/sys/code");
  return normalizeArray<SysCodeListItem>(response.data);
};

/** GET /sys/code/detail/{clss_tp_cd} — Get Sys Cd Detail */
export const getSysCodeDetail = async (
  clssTpCd: string,
): Promise<SysCodeDetailItem[]> => {
  const response = await apiClient.get<unknown>(
    `/sys/code/detail/${encodeURIComponent(clssTpCd)}`,
  );
  return normalizeArray<SysCodeDetailItem>(response.data);
};

/** GET /sys/code/{clss_tp_cd} — Get Code List */
export const getSysCodeByClass = async (
  clssTpCd: string,
): Promise<SysCodeDetailItem[]> => {
  const response = await apiClient.get<unknown>(
    `/sys/code/${encodeURIComponent(clssTpCd)}`,
  );
  return normalizeArray<SysCodeDetailItem>(response.data);
};

/** POST /sys/code — Insert Sys Cd */
export const createSysCode = async (
  payload: SysCodePayload,
): Promise<BaseResponse<unknown>> => {
  const response = await apiClient.post("/sys/code", payload);
  return response.data;
};

/** PUT /sys/code — Update Sys Cd */
export const updateSysCode = async (
  payload: SysCodePayload,
): Promise<BaseResponse<unknown>> => {
  const response = await apiClient.put("/sys/code", payload);
  return response.data;
};

/** POST /sys/code/detail — Insert Sys Cd Detail */
export const createSysCodeDetail = async (
  payload: SysCodeDetailPayload,
): Promise<BaseResponse<unknown>> => {
  const response = await apiClient.post("/sys/code/detail", payload);
  return response.data;
};

/** PUT /sys/code/detail — Update Sys Cd Detail */
export const updateSysCodeDetail = async (
  payload: SysCodeDetailPayload,
): Promise<BaseResponse<unknown>> => {
  const response = await apiClient.put("/sys/code/detail", payload);
  return response.data;
};
