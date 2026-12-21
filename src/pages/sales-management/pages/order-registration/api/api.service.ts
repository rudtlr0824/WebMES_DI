import { apiClient } from "@/shared/lib";
import type {
  CdItemLookupItem,
  SlDtlInsertBody,
  SlDtlInsertResponse,
  SlDtlListItem,
  SlDtlUpdateBody,
  SlMstInsertBody,
  SlMstInsertResponse,
  SlMstListItem,
  SlMstListParams,
  SlMstUpdateBody,
} from "./types";

const MST_LIST = "/sal/sl/mst/list";
const MST_BASE = "/sal/sl/mst";
const DTL_BASE = "/sal/sl/dtl";

/**
 * 수주 사업장 기본값 — 시스템 코드 A-001 의 100(본사).
 * 예전에는 `001` 을 썼는데, A-001 코드는 100 본사 / 200 공장이다.
 * 백엔드 답변 B4 (2026-10-08): "수주API도 100으로 사용, 사업장 콤보는 A-001"
 */
export const DEFAULT_SL_AREA_CD = "100";

function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const rec = body as { items?: unknown; data?: unknown };
  if (Array.isArray(rec.items)) return rec.items as T[];
  if (Array.isArray(rec.data)) return rec.data as T[];
  if (rec.data && typeof rec.data === "object") {
    const nested = rec.data as { items?: unknown };
    if (Array.isArray(nested.items)) return nested.items as T[];
  }
  return [];
}

// ─── Master ───────────────────────────────────────────────────────────────

export const getSlMstList = async (
  params: SlMstListParams,
): Promise<SlMstListItem[]> => {
  const response = await apiClient.get<unknown>(MST_LIST, {
    params: { area_cd: DEFAULT_SL_AREA_CD, ...params },
  });
  return unwrapList<SlMstListItem>(response.data);
};

/**
 * 등록 실패도 HTTP 200 + `rtn_cd: "ERR"` · `sl_rlse_no: null` 로 온다. 그대로 돌려주면 화면이
 * 성공으로 알고 폼 · 물품 내역을 비워 입력이 사라졌다 (검수3 #53 · #54 — 2026-11-04 서버가
 * "SL_RLSE_NO 에 NULL 값을 삽입할 수 없습니다" 로 실패) — 수주번호가 없으면 실패로 던진다
 */
export const insertSlMst = async (body: SlMstInsertBody): Promise<SlMstInsertResponse> => {
  const response = await apiClient.post<SlMstInsertResponse>(`${MST_BASE}/insert`, body);
  const result = response.data;
  if (!result?.sl_rlse_no) {
    throw new Error(result?.rtn_msg || "수주를 등록하지 못했습니다.");
  }
  return result;
};

export const updateSlMst = async (
  slRlseNo: string,
  body: SlMstUpdateBody,
): Promise<unknown> => {
  const response = await apiClient.put(`${MST_BASE}/${slRlseNo}`, body);
  return response.data;
};

export const deleteSlMst = async (slRlseNo: string): Promise<unknown> => {
  const response = await apiClient.delete(`${MST_BASE}/${slRlseNo}`);
  return response.data;
};

// ─── Detail ───────────────────────────────────────────────────────────────

export const getSlDtlList = async (
  slRlseNo: string,
): Promise<SlDtlListItem[]> => {
  const response = await apiClient.get<unknown>(`${DTL_BASE}/${slRlseNo}`);
  return unwrapList<SlDtlListItem>(response.data);
};

export const insertSlDtl = async (
  body: SlDtlInsertBody,
): Promise<SlDtlInsertResponse> => {
  const response = await apiClient.post<SlDtlInsertResponse>(
    `${DTL_BASE}/insert`,
    body,
  );
  return response.data;
};

export const updateSlDtl = async (
  slRlseNo: string,
  slRlseSeq: number,
  body: SlDtlUpdateBody,
): Promise<unknown> => {
  const response = await apiClient.put(
    `${DTL_BASE}/${slRlseNo}/${slRlseSeq}`,
    body,
  );
  return response.data;
};

export const deleteSlDtl = async (
  slRlseNo: string,
  slRlseSeq: number,
): Promise<unknown> => {
  const response = await apiClient.delete(
    `${DTL_BASE}/${slRlseNo}/${slRlseSeq}`,
  );
  return response.data;
};

// ─── Item catalog ─────────────────────────────────────────────────────────

export const getItemsByGroup = async (
  groupCode: string,
): Promise<CdItemLookupItem[]> => {
  // 백엔드가 path param → query param 으로 변경됨 (GET /cd/item?itmGrpClssCd=)
  const clss = groupCode?.trim() ?? "";
  const response = await apiClient.get<unknown>("/cd/item", {
    params: clss ? { itmGrpClssCd: clss } : undefined,
  });
  return unwrapList<CdItemLookupItem>(response.data);
};
