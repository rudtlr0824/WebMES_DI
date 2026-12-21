import { apiClient } from "@/shared/lib";
import type {
  CoCallItem,
  PurOrdDtlInsertBody,
  PurOrdDtlListItem,
  PurOrdDtlListParams,
  PurOrdDtlUpdateBody,
  PurOrdMstListItem,
  PurOrdMstListParams,
  PurOrdMstSubItem,
  PurOrdMstWriteBody,
  PurOrdWriteResult,
} from "./types";

const MST_LIST = "/pur/ord/mst/list";
const MST_BASE = "/pur/ord/mst";
const DTL_BASE = "/pur/ord/dtl";
const CO_CALL = "/cd/co-call";

/** 응답 봉투가 `{items: [...]}` 라 목록만 꺼낸다 */
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const rec = body as { items?: unknown; data?: unknown };
  if (Array.isArray(rec.items)) return rec.items as T[];
  if (Array.isArray(rec.data)) return rec.data as T[];
  return [];
}

export const getPurOrdMstList = async (
  params: PurOrdMstListParams,
): Promise<PurOrdMstListItem[]> => {
  const response = await apiClient.get<unknown>(MST_LIST, { params });
  return unwrapList<PurOrdMstListItem>(response.data);
};

/** 상세 정보 폼 — 응답 봉투가 `{item: {...}}` 라 한 건만 꺼낸다 */
export const getPurOrdMstSub = async (
  purOrdNo: string,
): Promise<PurOrdMstSubItem | null> => {
  const response = await apiClient.get<unknown>(
    `${MST_BASE}/sub/${encodeURIComponent(purOrdNo)}`,
  );
  const body = response.data;
  if (!body || typeof body !== "object") return null;
  // 매입처가 없는 발주는 서버가 `{"item": null}` 을 준다. `??` 는 null 을 그냥
  // 흘려보내 봉투 자체(`{item: null}`)를 돌려줬고, 화면은 "없음"과 "빈 값"을
  // 구분하지 못한 채 빈 폼만 보여줬다 — 봉투에 item 키가 있으면 그 값을 따른다.
  if ("item" in body) {
    return (body as { item: PurOrdMstSubItem | null }).item ?? null;
  }
  return body as PurOrdMstSubItem;
};

export const postPurOrdMst = async (
  body: PurOrdMstWriteBody,
): Promise<PurOrdWriteResult> => {
  // insert 는 발주명·계약명·지급조건을 받지 않는다 (스펙상 update 전용) —
  // 등록 직후 수정으로 채워진다
  const response = await apiClient.post<PurOrdWriteResult>(
    `${MST_BASE}/insert`,
    {
      area_cd: body.area_cd,
      pur_co_cd: body.pur_co_cd,
      pur_dt: body.pur_dt,
      pur_itm_cd: body.pur_itm_cd,
      pur_due_dt: body.pur_due_dt,
      pur_rmk: body.pur_rmk,
      currCd: body.currCd,
      sl_rlse_no: body.sl_rlse_no,
    },
  );
  return response.data;
};

export const putPurOrdMst = async (
  purOrdNo: string,
  body: PurOrdMstWriteBody,
): Promise<PurOrdWriteResult> => {
  const response = await apiClient.put<PurOrdWriteResult>(
    `${MST_BASE}/${encodeURIComponent(purOrdNo)}`,
    body,
  );
  return response.data;
};

export const deletePurOrdMst = async (
  purOrdNo: string,
): Promise<PurOrdWriteResult> => {
  const response = await apiClient.delete<PurOrdWriteResult>(
    `${MST_BASE}/${encodeURIComponent(purOrdNo)}`,
  );
  return response.data;
};

/** 매입처 콤보 — 응답이 `{data: [...]}` 또는 배열 그대로 온다 */
export const getCoCallList = async (): Promise<CoCallItem[]> => {
  const response = await apiClient.get<unknown>(CO_CALL);
  return unwrapList<CoCallItem>(response.data);
};

export const getPurOrdDtlList = async ({
  pur_ord_no,
  pur_co_cd,
}: PurOrdDtlListParams): Promise<PurOrdDtlListItem[]> => {
  const response = await apiClient.get<unknown>(
    `${DTL_BASE}/${encodeURIComponent(pur_ord_no)}`,
    { params: { pur_co_cd } },
  );
  return unwrapList<PurOrdDtlListItem>(response.data);
};

export const postPurOrdDtl = async (
  body: PurOrdDtlInsertBody,
): Promise<PurOrdWriteResult> => {
  const response = await apiClient.post<PurOrdWriteResult>(
    `${DTL_BASE}/insert`,
    body,
  );
  return response.data;
};

export const putPurOrdDtl = async (
  purOrdNo: string,
  purOrdSeq: number,
  body: PurOrdDtlUpdateBody,
): Promise<PurOrdWriteResult> => {
  const response = await apiClient.put<PurOrdWriteResult>(
    `${DTL_BASE}/${encodeURIComponent(purOrdNo)}/${purOrdSeq}`,
    body,
  );
  return response.data;
};

export const deletePurOrdDtl = async (
  purOrdNo: string,
  purOrdSeq: number,
): Promise<PurOrdWriteResult> => {
  const response = await apiClient.delete<PurOrdWriteResult>(
    `${DTL_BASE}/${encodeURIComponent(purOrdNo)}/${purOrdSeq}`,
  );
  return response.data;
};
