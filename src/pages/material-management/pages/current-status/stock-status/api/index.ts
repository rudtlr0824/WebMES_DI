import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/lib";

/** `GET /inaud/in/history` 응답 항목 */
export type InHistoryItem = {
  rn?: number;
  /** 거래처명 */
  coNm?: string | null;
  /** 창고명 */
  prodLocNm?: string | null;
  /** 수불유형명 */
  inaudNm?: string | null;
  /** 입고일자 */
  inaudDt?: string | null;
  /** 입고번호 및 순번 */
  insrlNo?: string | null;
  /** 품목군명 — 화면의 `분류` */
  mtrlNmNm?: string | null;
  /** 품목 대그룹명 */
  n1stItmGrpNm?: string | null;
  /** 품목 중그룹명 */
  n2ndItmGrpNm?: string | null;
  itmCd?: string | null;
  itmNm?: string | null;
  itmSzNm?: string | null;
  /** 입고 수량 */
  inaudQty?: string | null;
  uomNm?: string | null;
  /** 입고 비고 */
  inaudRmk?: string | null;
};

export type InHistoryParams = {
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

const getInHistory = async (
  params: InHistoryParams,
): Promise<InHistoryItem[]> => {
  const response = await apiClient.get<unknown>("/inaud/in/history", {
    params,
  });
  return unwrapList<InHistoryItem>(response.data);
};

export const useInHistoryQuery = (params: InHistoryParams) =>
  useQuery<InHistoryItem[]>({
    queryKey: ["stock-status", "in-history", params],
    queryFn: () => getInHistory(params),
    enabled: Boolean(params.fmDt?.trim()) && Boolean(params.toDt?.trim()),
  });
