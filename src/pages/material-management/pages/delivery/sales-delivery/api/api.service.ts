import { apiClient } from "@/shared/lib";
import type {
  IgsDeleteParams,
  IgsDetailListItem,
  IgsHistoryItem,
  IgsInsertBody,
  IgsMastListItem,
  IgsWriteResponse,
} from "./types";

const MAST_LIST = "/inaud/igs/mast/list";
const DETAIL_LIST = "/inaud/igs/detail/list";
const IGS_BASE = "/inaud/igs";
const HISTORY_LIST = "/inaud/igs/history";

/** 응답 봉투가 `{rtnCd, rtnMsg, data}` 라 목록만 꺼낸다 */
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const data = (body as { data?: unknown }).data;
  return Array.isArray(data) ? (data as T[]) : [];
}

export const getIgsMastList = async (params: {
  fmDt: string;
  toDt: string;
  coNo?: string;
}): Promise<IgsMastListItem[]> => {
  const response = await apiClient.get<unknown>(MAST_LIST, { params });
  return unwrapList<IgsMastListItem>(response.data);
};

export const getIgsDetailList = async (params: {
  slRlseNo: string;
  routCd: string;
}): Promise<IgsDetailListItem[]> => {
  const response = await apiClient.get<unknown>(DETAIL_LIST, { params });
  return unwrapList<IgsDetailListItem>(response.data);
};

export const insertIgs = async (body: IgsInsertBody) => {
  const response = await apiClient.post(IGS_BASE, body);
  return response.data;
};

/** 판매출고 내역 — 거래처코드를 비우면 전체 거래처 */
export const getIgsHistory = async (params: {
  fmDt: string;
  toDt: string;
  coNo?: string;
}): Promise<IgsHistoryItem[]> => {
  const response = await apiClient.get<unknown>(HISTORY_LIST, { params });
  return unwrapList<IgsHistoryItem>(response.data);
};

/** 판매등록 내역 삭제 — 판매등록번호·순번은 경로, 연결된 수불번호·순번은 쿼리 */
export const deleteIgs = async ({
  slOrdNo,
  slOrdSeq,
  insrlNo,
  insrlSeq,
}: IgsDeleteParams): Promise<IgsWriteResponse> => {
  const response = await apiClient.delete<IgsWriteResponse>(
    `${IGS_BASE}/${encodeURIComponent(slOrdNo)}/${encodeURIComponent(String(slOrdSeq))}`,
    { params: { insrlNo, insrlSeq } },
  );
  return response.data;
};
