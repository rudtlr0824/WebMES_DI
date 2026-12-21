import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/shared/lib";

/**
 * [1614] 자재청구 의뢰등록 — `/comm/item/request*` (노션 자재관리 신규메뉴 개발 연동
 * 요청건 26-10-28). chnlCd · 등록자는 서버가 로그인 정보로 채운다 — 보내지 않는다.
 * 수량은 정밀도를 지키려고 문자열(Decimal)로 오가고, 상세 행의 키는 `rqstItmSeq` 다
 * (`rn` 은 표시용 순번이라 키로 쓰면 안 된다).
 */

/** `GET /comm/item/request` — 청구서 마스터 */
export type RequestMasterItem = {
  rn?: number;
  rqstItmNo: string;
  /** 청구일자 */
  rqstDt?: string | null;
  /** 요청부서 ID — 이름은 `/sys/user` 에서 찾는다 */
  rqstDeptId?: string | null;
  /** 요청자 ID */
  rqstUsrId?: string | null;
};

/** `GET /comm/item/request/detail` — 청구 상세 품목 */
export type RequestDetailItem = {
  rn?: number;
  rqstItmNo?: string | null;
  rqstItmSeq: number;
  rqstItmCd?: string | null;
  itmNm?: string | null;
  itmSzNm?: string | null;
  uomCd?: string | null;
  /** 청구수량 (Decimal 문자열) */
  rqstItmQty?: string | number | null;
  rqstItmRsn?: string | null;
  rqstItmRmk?: string | null;
  /** 이미 불출된 수량 — 읽기 전용, 보내지 않는다 */
  rqstOutQty?: string | number | null;
  /** Y: 수정·삭제 가능 / N: 불출된 품목이라 불가 */
  editableFlg?: string | null;
  rqstDeptId?: string | null;
  rqstUsrId?: string | null;
};

export type RequestListParams = { fmDt?: string; toDt?: string };

/** 추가 · 수정 행 공통 — 품명·규격·단위는 보내지 않는다 (명세 6.2) */
type BatchItemFields = {
  rqstItmCd: string;
  rqstItmQty: string;
  rqstItmRsn: string | null;
  rqstItmRmk: string | null;
};

/** `POST /comm/item/request/batch` — 마스터 + 상세 추가·수정·삭제를 한 트랜잭션으로 */
export type RequestBatchBody = {
  /** 새 청구서면 null — 번호는 서버가 매긴다 */
  rqstItmNo: string | null;
  rqstDt: string;
  rqstDeptId: string;
  rqstUsrId: string;
  insertItems: BatchItemFields[];
  /** PATCH 가 아니다 — 고친 행은 필요한 칸을 모두 보낸다 (명세 7.3) */
  updateItems: Array<BatchItemFields & { rqstItmSeq: number }>;
  deleteItems: Array<{ rqstItmSeq: number }>;
};

export type RequestBatchResponse = {
  rtnCd?: string;
  rtnMsg?: string;
  rqstItmNo?: string;
};

export const requestKeys = {
  all: ["material-request"] as const,
  list: (params: RequestListParams) =>
    [...requestKeys.all, "list", params] as const,
  detail: (rqstItmNo: string | null) =>
    [...requestKeys.all, "detail", rqstItmNo ?? ""] as const,
};

/** 응답 봉투가 `{rtnCd, rtnMsg, data}` 라 목록만 꺼낸다 */
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const data = (body as { data?: unknown }).data;
  return Array.isArray(data) ? (data as T[]) : [];
}

const getRequestList = async (params: RequestListParams) => {
  const response = await apiClient.get<unknown>("/comm/item/request", {
    params: {
      fmDt: params.fmDt || undefined,
      toDt: params.toDt || undefined,
    },
  });
  return unwrapList<RequestMasterItem>(response.data);
};

const getRequestDetail = async (rqstItmNo: string) => {
  const response = await apiClient.get<unknown>("/comm/item/request/detail", {
    params: { rqstItmNo },
  });
  return unwrapList<RequestDetailItem>(response.data);
};

export const useRequestListQuery = (
  params: RequestListParams,
  enabled = true,
) =>
  useQuery<RequestMasterItem[]>({
    queryKey: requestKeys.list(params),
    queryFn: () => getRequestList(params),
    enabled,
  });

/** 저장된 청구서만 조회한다 — 새 청구서(번호 없음)는 부르지 않는다 */
export const useRequestDetailQuery = (rqstItmNo: string | null) =>
  useQuery<RequestDetailItem[]>({
    queryKey: requestKeys.detail(rqstItmNo),
    queryFn: () => getRequestDetail(rqstItmNo ?? ""),
    enabled: Boolean(rqstItmNo),
  });

export const useSaveRequestMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: RequestBatchBody) => {
      // 품목 없는 새 청구서는 마스터만 등록한다 — `/batch` 는 새 청구서에 품목 1건 이상을
      // 요구해 422 를 준다 (검수3 #102, 김경식 26-11-06). 품목이 있으면 한 트랜잭션인 `/batch`
      if (body.rqstItmNo === null && body.insertItems.length === 0) {
        const { rqstDt, rqstDeptId, rqstUsrId } = body;
        const response = await apiClient.post<RequestBatchResponse>(
          "/comm/item/request",
          { rqstDt, rqstDeptId, rqstUsrId },
        );
        return response.data;
      }
      const response = await apiClient.post<RequestBatchResponse>(
        "/comm/item/request/batch",
        body,
      );
      return response.data;
    },
    // 성공하든 실패하든 목록·상세를 다시 받는다 — 실패해도 서버 상태를 확인해야 한다 (명세 8 · 11)
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: requestKeys.all }),
  });
};

/** 청구서 전체 삭제 — 불출된 품목이 있으면 서버가 막는다 (명세 5.8) */
export const useDeleteRequestMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (rqstItmNo: string) => {
      const response = await apiClient.delete("/comm/item/request", {
        params: { rqstItmNo },
      });
      return response.data;
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: requestKeys.all }),
  });
};
