import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/lib";

/** `GET /inaud/out/history` 응답 항목 */
export type OutHistoryItem = {
  rn?: number;
  /** 거래처명 */
  coNm?: string | null;
  /** 창고명 */
  prodLocNm?: string | null;
  /** 수불유형명 */
  inaudNm?: string | null;
  /** 출고일자 */
  inaudDt?: string | null;
  /** 출고번호 및 순번 */
  insrlNo?: string | null;
  itmCd?: string | null;
  itmNm?: string | null;
  itmSzNm?: string | null;
  /** 출고 수량 */
  inaudQty?: string | null;
  uomNm?: string | null;
  /** 출고 비고 */
  inaudRmk?: string | null;
};

export type OutHistoryParams = {
  fmDt: string;
  toDt: string;
  /** 수불유형코드 — 조회단의 `수불유형` */
  inaudCd?: string;
};

/** 응답 봉투가 `{rtnCd, rtnMsg, data}` 라 목록만 꺼낸다 */
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const data = (body as { data?: unknown }).data;
  return Array.isArray(data) ? (data as T[]) : [];
}

const getOutHistory = async (
  params: OutHistoryParams,
): Promise<OutHistoryItem[]> => {
  const response = await apiClient.get<unknown>("/inaud/out/history", {
    params,
  });
  return unwrapList<OutHistoryItem>(response.data);
};

export const useOutHistoryQuery = (params: OutHistoryParams) =>
  useQuery<OutHistoryItem[]>({
    queryKey: ["delivery-status", "out-history", params],
    queryFn: () => getOutHistory(params),
    enabled: Boolean(params.fmDt?.trim()) && Boolean(params.toDt?.trim()),
  });
