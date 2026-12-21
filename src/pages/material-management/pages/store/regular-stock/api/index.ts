import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/shared/lib";

/** `GET /inaud/rgu/mast/list` — 발주 정입고 거래처 목록 */
export type RguMastListItem = {
  /** 거래처코드 — 상세 조회 키 */
  coNo: string;
  coNm?: string | null;
};

/** `GET /inaud/rgu/detail/list` — 발주 정입고 품목 상세 */
export type RguDetailListItem = {
  rn?: number;
  /** 발주일자 */
  purDt?: string | null;
  /** 발주번호 및 순번 */
  purOrdNm?: string | null;
  itmCd?: string | null;
  itmNm?: string | null;
  itmSzNm?: string | null;
  uomNm?: string | null;
  /** 가입고수량 */
  itmQty?: string | null;
  /** 정입고 가능 잔량 */
  purRmnQty?: string | null;
  /** 정입고 수량 */
  purInQty?: string | null;
  /** 거래처 단가 */
  coUtPrc?: string | null;
  /** 정입고 금액 */
  purAmt?: string | null;
  /** 가입고번호 및 순번 */
  inaudTmpNm?: string | null;
  /** 정입고 비고 */
  itmRmk?: string | null;
  inaudTmpNo?: string;
  inaudTmpSeq?: string;
  purOrdNo?: string | null;
  purOrdSeq?: string | null;
};

/** 응답 봉투가 `{rtnCd, rtnMsg, data}` 라 목록만 꺼낸다 */
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const data = (body as { data?: unknown }).data;
  return Array.isArray(data) ? (data as T[]) : [];
}

const getRguMastList = async (params: {
  fmDt: string;
  toDt: string;
}): Promise<RguMastListItem[]> => {
  const response = await apiClient.get<unknown>("/inaud/rgu/mast/list", {
    params,
  });
  return unwrapList<RguMastListItem>(response.data);
};

export const useRguMastListQuery = (fmDt: string, toDt: string) =>
  useQuery<RguMastListItem[]>({
    queryKey: ["regular-stock", "rgu-mast", fmDt, toDt],
    queryFn: () => getRguMastList({ fmDt, toDt }),
    enabled: Boolean(fmDt?.trim()) && Boolean(toDt?.trim()),
  });

const getRguDetailList = async (params: {
  coCd: string;
  fmDt: string;
  toDt: string;
}): Promise<RguDetailListItem[]> => {
  const response = await apiClient.get<unknown>("/inaud/rgu/detail/list", {
    params,
  });
  return unwrapList<RguDetailListItem>(response.data);
};

/**
 * 문서 2026.08.21: 상세는 마스터에서 고른 거래처와
 * **마스터와 같은 일자**로 조회한다.
 * 가입고(`/inaud/tmp/detail/list`)는 파라미터 이름이 `coNo` 인데
 * 정입고는 `coCd` 다 — 서버 정의가 서로 다르니 그대로 맞춰 보낸다.
 */
export const useRguDetailListQuery = (
  coNo: string | null,
  fmDt: string,
  toDt: string,
) =>
  useQuery<RguDetailListItem[]>({
    queryKey: ["regular-stock", "rgu-detail", coNo ?? "", fmDt, toDt],
    queryFn: () => getRguDetailList({ coCd: coNo as string, fmDt, toDt }),
    enabled: Boolean(coNo) && Boolean(fmDt?.trim()) && Boolean(toDt?.trim()),
  });

/** `GET /inaud/rgu/history` — 발주 정입고 등록내역 한 건 */
export type RguHistoryItem = {
  rn?: number;
  /** 정입고 등록일자 */
  creDt?: string | null;
  /** 입고번호 및 순번 */
  insrlNm?: string | null;
  coNo?: string | null;
  coNm?: string | null;
  itmCd?: string | null;
  itmNm?: string | null;
  itmSzNm?: string | null;
  /** 발주수량 */
  purQty?: string | null;
  /** 가입고수량 */
  itmQty?: string | null;
  /** 정입고수량 */
  inaudQty?: string | null;
  /** 정입고 잔량 */
  purRmnQty?: string | null;
  uomNm?: string | null;
  inaudPrc?: string | null;
  inaudAmt?: string | null;
  /** 발주번호 및 순번 */
  purOrdNm?: string | null;
  inaudRmk?: string | null;
  ordNo?: string | null;
  ordSeq?: string | null;
  insrlNo: string;
  insrlSeq: string;
};

const getRguHistory = async (params: {
  fmDt: string;
  toDt: string;
}): Promise<RguHistoryItem[]> => {
  const response = await apiClient.get<unknown>("/inaud/rgu/history", {
    params,
  });
  return unwrapList<RguHistoryItem>(response.data);
};

/** 정입고 내역 — 기간으로만 조회한다 (거래처 파라미터가 없다) */
export const useRguHistoryQuery = (
  fmDt: string,
  toDt: string,
  enabled: boolean,
) =>
  useQuery<RguHistoryItem[]>({
    queryKey: ["regular-stock", "rgu-history", fmDt, toDt],
    queryFn: () => getRguHistory({ fmDt, toDt }),
    enabled: enabled && Boolean(fmDt) && Boolean(toDt),
  });

/**
 * `POST /inaud/rgu` — 발주 정입고 등록. 검사가 끝난 가입고 한 줄을 정입고로
 * 올린다 (`prvOrdNo/Seq` = 원본 가입고번호/순번). 배열을 받지 않아 화면에서
 * 한 줄씩 부른다.
 */
export type RguInsertRequest = {
  inaudDt: string;
  inaudRmk?: string | null;
  coNo: string;
  locCd: string;
  itmCd: string;
  inaudQty: number;
  ordNo: string;
  ordSeq: string;
  inaudPrc?: number | null;
  inaudAmt?: number | null;
  prvOrdNo: string;
  prvOrdSeq: number;
};

export type RguInsertResponse = {
  rtnCd?: string;
  rtnMsg?: string;
};

const postRgu = async (body: RguInsertRequest): Promise<RguInsertResponse> => {
  const response = await apiClient.post<RguInsertResponse>("/inaud/rgu", body);
  return response.data;
};

export const useRguInsertMutation = () =>
  useMutation<RguInsertResponse, unknown, RguInsertRequest>({
    mutationFn: postRgu,
  });

/** `DELETE /inaud/rgu` — 정입고 상세 한 줄 (body 로 보낸다) */
export type RguDeleteParams = {
  insrlNo: string;
  insrlSeq: string;
  ordNo: string;
  ordSeq: string;
};

export type RguDeleteResponse = {
  rtnCd?: string;
  rtnMsg?: string;
};

const deleteRgu = async (body: RguDeleteParams): Promise<RguDeleteResponse> => {
  const response = await apiClient.delete<RguDeleteResponse>("/inaud/rgu", {
    data: body,
  });
  return response.data;
};

/** 지우고 나면 거래처·발주 목록의 잔량도 달라지므로 이 화면 조회를 모두 새로 부른다 */
export const useRguDeleteMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<RguDeleteResponse, unknown, RguDeleteParams>({
    mutationFn: deleteRgu,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["regular-stock"] }),
  });
};
