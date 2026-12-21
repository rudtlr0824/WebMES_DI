import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/shared/lib";
import { inaudKeys } from "@/entities/inaud";

/** `GET /inaud/tmp/mast/list` — 발주 가입고 거래처 목록 */
export type TmpMastListItem = {
  /** 거래처코드 — 상세 조회 키 */
  coNo: string;
  coNm?: string | null;
};

/** `GET /inaud/tmp/detail/list` — 발주 가입고 상세 */
export type TmpDetailListItem = {
  rn?: number;
  /** 발주일자 */
  purDt?: string | null;
  /** 발주번호 및 순번 */
  purOrdNm?: string | null;
  itmCd?: string | null;
  itmNm?: string | null;
  itmSzNm?: string | null;
  uomNm?: string | null;
  /** 검사 유무 표시명 */
  inspFlg?: string | null;
  /** 발주수량 */
  purQty?: string | null;
  /** 가입고 가능 잔량 */
  purRmnQty?: string | null;
  /** 현재 업무 기준 입고수량 */
  purInQty?: string | null;
  /** 거래처 단가 */
  coUtPrc?: string | null;
  /** 발주 금액 */
  purAmt?: string | null;
  /** 발주 품목 비고 */
  purItmRmk?: string | null;
  purOrdNo?: string;
  purOrdSeq?: string;
};

/** 응답 봉투가 `{rtnCd, rtnMsg, data}` 라 목록만 꺼낸다 */
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const data = (body as { data?: unknown }).data;
  return Array.isArray(data) ? (data as T[]) : [];
}

const getTmpMastList = async (params: {
  fmDt: string;
  toDt: string;
}): Promise<TmpMastListItem[]> => {
  const response = await apiClient.get<unknown>("/inaud/tmp/mast/list", {
    params,
  });
  return unwrapList<TmpMastListItem>(response.data);
};

export const useTmpMastListQuery = (fmDt: string, toDt: string) =>
  useQuery<TmpMastListItem[]>({
    queryKey: ["order-subscription", "tmp-mast", fmDt, toDt],
    queryFn: () => getTmpMastList({ fmDt, toDt }),
    enabled: Boolean(fmDt?.trim()) && Boolean(toDt?.trim()),
  });

const getTmpDetailList = async (params: {
  coNo: string;
  fmDt: string;
  toDt: string;
}): Promise<TmpDetailListItem[]> => {
  const response = await apiClient.get<unknown>("/inaud/tmp/detail/list", {
    params,
  });
  return unwrapList<TmpDetailListItem>(response.data);
};

/**
 * 문서 2026.08.21: 상세는 마스터에서 고른 `coNo` 와
 * **마스터와 같은 일자**로 조회한다.
 */
export const useTmpDetailListQuery = (
  coNo: string | null,
  fmDt: string,
  toDt: string,
) =>
  useQuery<TmpDetailListItem[]>({
    queryKey: ["order-subscription", "tmp-detail", coNo ?? "", fmDt, toDt],
    queryFn: () => getTmpDetailList({ coNo: coNo as string, fmDt, toDt }),
    enabled: Boolean(coNo) && Boolean(fmDt?.trim()) && Boolean(toDt?.trim()),
  });

/** `POST /inaud/tmp` — 발주 가입고 등록. 한 번에 품목 한 줄이다 */
export type TmpInsertRequest = {
  /** 사업장/영역코드 */
  areaCd: string;
  /** LOT 생성 기준 가입고일자 `YYYY-MM-DD` */
  inaudDt: string;
  purOrdNo: string;
  purOrdSeq: string | number;
  /** 거래처코드 */
  coCd: string;
  /** 창고코드 */
  locCd: string;
  itmCd: string;
  /** 실제 가입고 등록수량 */
  itmQty: number;
  /** LOT 생성 함수 전달 수량 */
  purInQty: number;
  /** 가입고 비고 */
  itmRmk?: string | null;
  /** 거래처 단가 */
  coUtPrc?: number | null;
};

export type TmpInsertResponse = {
  rtnCd?: string;
  rtnMsg?: string;
  /** 생성된 가입고번호 */
  inaudTmpNo?: string;
  inaudTmpSeq?: string;
  lotCd?: string | null;
  lotResult?: string | null;
};

const postTmpInsert = async (
  body: TmpInsertRequest,
): Promise<TmpInsertResponse> => {
  const response = await apiClient.post<TmpInsertResponse>("/inaud/tmp", body);
  return response.data;
};

/**
 * 가입고 등록. 여러 줄을 고르면 화면에서 한 줄씩 부른다 — API 가 배열을
 * 받지 않는다.
 */
export const useTmpInsertMutation = () =>
  useMutation<TmpInsertResponse, unknown, TmpInsertRequest>({
    mutationFn: postTmpInsert,
  });

/*
 * 가입고 내역(`GET /inaud/tmp/history`)은 [1611] 가입고현황도 같이 쓰므로
 * `@/entities/inaud` 로 옮겼다 (useInaudTmpHistoryQuery · mapInaudTmpHistoryItem).
 */

export type TmpDeleteParams = {
  inaudTmpNo: string;
  inaudTmpSeq: string;
};

export type TmpDeleteResponse = {
  rtnCd?: string;
  rtnMsg?: string;
};

const deleteTmp = async ({
  inaudTmpNo,
  inaudTmpSeq,
}: TmpDeleteParams): Promise<TmpDeleteResponse> => {
  const response = await apiClient.delete<TmpDeleteResponse>(
    `/inaud/tmp/${encodeURIComponent(inaudTmpNo)}/${encodeURIComponent(inaudTmpSeq)}`,
  );
  return response.data;
};

/**
 * 가입고 내역 삭제 — 기존 삭제 트리거의 오류가 `rtnMsg` 로 올 수 있다.
 * 지우면 발주 잔량이 되살아나므로 뒤의 발주 정보 목록(디테일)·매입처 목록도
 * 다시 조회한다 (2-test)
 */
export const useTmpDeleteMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<TmpDeleteResponse, unknown, TmpDeleteParams>({
    mutationFn: deleteTmp,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["order-subscription"] });
      // 가입고 내역은 entities/inaud 의 키다 — 같이 다시 부른다
      void queryClient.invalidateQueries({
        queryKey: inaudKeys.tmpHistoryAll(),
      });
    },
  });
};
