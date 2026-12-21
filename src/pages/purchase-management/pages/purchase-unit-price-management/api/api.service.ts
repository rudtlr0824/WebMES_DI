import { apiClient } from "@/shared/lib";
import type {
  CoCallItem,
  PurPrcMtrlDtlDeleteParams,
  PurPrcMtrlDtlInsertBody,
  PurPrcMtrlDtlKey,
  PurPrcMtrlDtlListItem,
  PurPrcMtrlDtlListParams,
  PurPrcMtrlDtlUpdateBody,
  PurPrcMtrlMstListItem,
  PurPrcMtrlMstListParams,
  PurPrcWriteResult,
} from "./types";

const CO_CALL = "/cd/co-call";
const MST_LIST = "/pur/prc/mtrl/mst/list";
const DTL_BASE = "/pur/prc/mtrl/dtl";

/** 응답 봉투가 `{items: [...]}` 라 목록만 꺼낸다 */
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const rec = body as { items?: unknown; data?: unknown };
  if (Array.isArray(rec.items)) return rec.items as T[];
  if (Array.isArray(rec.data)) return rec.data as T[];
  return [];
}

/** 빈 문자열을 그대로 보내면 422 가 나는 파라미터가 있어 값이 있는 것만 추린다 */
function compact<T extends object>(params: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== "",
    ),
  ) as Partial<T>;
}

const seg = (value: string) => encodeURIComponent(value);

export const getPurPrcMtrlMstList = async (
  params: PurPrcMtrlMstListParams,
): Promise<PurPrcMtrlMstListItem[]> => {
  const response = await apiClient.get<unknown>(MST_LIST, {
    params: compact(params),
  });
  return unwrapList<PurPrcMtrlMstListItem>(response.data);
};

export const getPurPrcMtrlDtlList = async ({
  itm_cd,
  ...query
}: PurPrcMtrlDtlListParams): Promise<PurPrcMtrlDtlListItem[]> => {
  const response = await apiClient.get<unknown>(`${DTL_BASE}/${seg(itm_cd)}`, {
    params: compact(query),
  });
  return unwrapList<PurPrcMtrlDtlListItem>(response.data);
};

export const postPurPrcMtrlDtl = async (
  body: PurPrcMtrlDtlInsertBody,
): Promise<PurPrcWriteResult> => {
  const response = await apiClient.post<PurPrcWriteResult>(
    `${DTL_BASE}/insert`,
    body,
  );
  return response.data;
};

export const putPurPrcMtrlDtl = async (
  key: PurPrcMtrlDtlKey,
  body: PurPrcMtrlDtlUpdateBody,
): Promise<PurPrcWriteResult> => {
  const path = [key.itm_cd, key.co_no, key.cng_aply_dt, key.itm_bztp_flg]
    .map(seg)
    .join("/");
  const response = await apiClient.put<PurPrcWriteResult>(
    `${DTL_BASE}/${path}`,
    body,
  );
  return response.data;
};

export const deletePurPrcMtrlDtl = async ({
  itm_cd,
  itm_bztp_flg,
  ...query
}: PurPrcMtrlDtlDeleteParams): Promise<PurPrcWriteResult> => {
  const response = await apiClient.delete<PurPrcWriteResult>(
    `${DTL_BASE}/${seg(itm_cd)}/${seg(itm_bztp_flg)}`,
    { params: compact(query) },
  );
  return response.data;
};

/** `GET /cd/co-call` — 단가 이력의 `거래처` 콤보 */
export const getCoCallList = async (): Promise<CoCallItem[]> => {
  const response = await apiClient.get<unknown>(CO_CALL);
  return unwrapList<CoCallItem>(response.data);
};
