import { apiClient } from "@/shared/lib";
import type {
  PurCalClzCancelParams,
  PurCalClzCloseBody,
  PurCalClzDtlListItem,
  PurCalClzDtlListParams,
  PurCalClzMstListItem,
  PurCalClzMstListParams,
  PurCalClzWriteResult,
} from "./types";

const MST_LIST = "/pur/cal/clz/mst/list";
const DTL_BASE = "/pur/cal/clz/dtl";
const CLOSE = "/pur/cal/clz/close";
const CANCEL = "/pur/cal/clz/cancel";

/** 응답 봉투가 `{items: [...]}` 라 목록만 꺼낸다 */
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const rec = body as { items?: unknown; data?: unknown };
  if (Array.isArray(rec.items)) return rec.items as T[];
  if (Array.isArray(rec.data)) return rec.data as T[];
  return [];
}

/** 선택 파라미터는 값이 있을 때만 보낸다 (빈 값은 서버가 걸러 내지 않는다) */
function compact<T extends object>(params: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== "",
    ),
  ) as Partial<T>;
}

export const getPurCalClzMstList = async (
  params: PurCalClzMstListParams,
): Promise<PurCalClzMstListItem[]> => {
  const response = await apiClient.get<unknown>(MST_LIST, {
    params: compact(params),
  });
  return unwrapList<PurCalClzMstListItem>(response.data);
};

export const getPurCalClzDtlList = async ({
  co_no,
  ...query
}: PurCalClzDtlListParams): Promise<PurCalClzDtlListItem[]> => {
  const response = await apiClient.get<unknown>(
    `${DTL_BASE}/${encodeURIComponent(co_no)}`,
    { params: compact(query) },
  );
  return unwrapList<PurCalClzDtlListItem>(response.data);
};

export const postPurCalClzClose = async (
  body: PurCalClzCloseBody,
): Promise<PurCalClzWriteResult> => {
  const response = await apiClient.post<PurCalClzWriteResult>(CLOSE, body);
  return response.data;
};

/** 마감 취소 — 취소 대상 한 줄을 여섯 개 키로 지목한다 */
export const deletePurCalClzCancel = async (
  params: PurCalClzCancelParams,
): Promise<PurCalClzWriteResult> => {
  const response = await apiClient.delete<PurCalClzWriteResult>(CANCEL, {
    params,
  });
  return response.data;
};
