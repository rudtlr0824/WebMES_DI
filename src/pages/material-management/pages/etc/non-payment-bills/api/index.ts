import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/lib";

/**
 * `GET /comm/item/request/status` 응답 항목 — 청구상세 × 불출 회차 한 줄.
 * 불출이력이 없는 청구상세도 한 줄로 오고, 그때 불출번호·순번은 null 이다.
 * 수량은 정밀도를 지키려고 문자열(Decimal)로 온다.
 */
export type RequestStatusItem = {
  rn?: number;
  /** 청구일자 */
  rqstDt?: string | null;
  /** 청구번호 */
  rqstItmNo?: string | null;
  /** 청구상세 순번 */
  rqstItmSeq?: number | null;
  /** 불출번호 — 불출 전이면 null */
  insrlNo?: string | null;
  /** 불출상세 순번 — 불출 전이면 null */
  insrlSeq?: number | null;
  /** 품목분류명 (L-001) */
  itmGrpNm?: string | null;
  itmCd?: string | null;
  itmNm?: string | null;
  itmSzNm?: string | null;
  /** 청구수량 */
  rqstItmQty?: string | null;
  /** 이 회차의 불출수량 — 불출 전이면 "0.00000" */
  inaudQty?: string | null;
  /** 지금 기준 잔량 — 같은 청구상세의 회차마다 같은 값이 반복된다 */
  rmnQty?: string | null;
  rqstItmRsn?: string | null;
  /** 요청부서 ID */
  rqstDeptId?: string | null;
  /** 요청자 ID */
  rqstUsrId?: string | null;
  /** 청구비고 */
  rqstItmRmk?: string | null;
};

/** 청구등록일자(RQST_DT) 기간 — 둘 다 비우면 전체 기간 */
export type RequestStatusParams = {
  fmDt?: string;
  toDt?: string;
};

export const requestStatusKeys = {
  all: ["material-request-status"] as const,
  list: (params: RequestStatusParams) =>
    [...requestStatusKeys.all, params] as const,
};

/** 응답 봉투가 `{rtnCd, rtnMsg, data}` 라 목록만 꺼낸다 */
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const data = (body as { data?: unknown }).data;
  return Array.isArray(data) ? (data as T[]) : [];
}

const getRequestStatus = async (
  params: RequestStatusParams,
): Promise<RequestStatusItem[]> => {
  const response = await apiClient.get<unknown>("/comm/item/request/status", {
    params: {
      fmDt: params.fmDt || undefined,
      toDt: params.toDt || undefined,
    },
  });
  return unwrapList<RequestStatusItem>(response.data);
};

export const useRequestStatusQuery = (
  params: RequestStatusParams,
  enabled = true,
) =>
  useQuery<RequestStatusItem[]>({
    queryKey: requestStatusKeys.list(params),
    queryFn: () => getRequestStatus(params),
    enabled,
  });
