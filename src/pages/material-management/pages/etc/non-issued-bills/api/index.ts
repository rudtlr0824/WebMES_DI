import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/shared/lib";

/**
 * [1616] 자재청구 불출 — `/comm/item/out*` (노션 자재관리 신규메뉴 개발 연동 요청건
 * 26-10-28, 2. 자재청구 불출). chnlCd · 등록자는 서버가 로그인 정보로 채운다.
 * 수량은 정밀도를 지키려고 문자열(Decimal)로 온다. 청구상세의 키는 `rqstItmSeq`,
 * 출고이력의 키는 `insrlNo + insrlSeq` 다 (`rn` 은 표시용 순번이라 키로 쓰지 않는다).
 */

/** `GET /comm/item/out` — 청구서 마스터 */
export type IssueMasterItem = {
  rn?: number;
  rqstItmNo: string;
  rqstDt?: string | null;
  /** 요청부서 ID — 이름은 `/sys/user` 에서 찾는다 */
  rqstDeptId?: string | null;
  /** 요청자 ID */
  rqstUsrId?: string | null;
  /** 청구 상세 건수 */
  itmCnt?: number | null;
  /** 출고이력이 있는 품목 건수 */
  outItmCnt?: number | null;
  /** N 미출고 · P 부분출고 · C 출고완료 */
  outSts?: string | null;
  outStsNm?: string | null;
};

/** `GET /comm/item/out/detail` — 출고 대상 품목 */
export type IssueDetailItem = {
  rn?: number;
  rqstItmNo?: string | null;
  rqstItmSeq: number;
  rqstItmCd?: string | null;
  itmNm?: string | null;
  itmSzNm?: string | null;
  uomCd?: string | null;
  /** 원 청구수량 */
  rqstItmQty?: string | number | null;
  /** 이미 출고된 누적수량 — 사용자 입력값이 아니다 */
  outQty?: string | number | null;
  /** 청구잔량 = 청구수량 - 누적출고 */
  rmnQty?: string | number | null;
  rqstItmRsn?: string | null;
  rqstItmRmk?: string | null;
  outSts?: string | null;
  outStsNm?: string | null;
  /** Y: 청구잔량이 있다 (재고가 충분하다는 뜻은 아니다) / N: 추가 출고 불가 */
  outPossFlg?: string | null;
};

/** `GET /comm/item/out/history` — 출고불출내역 (출고 회차별 한 줄) */
export type IssueHistoryItem = {
  rn?: number;
  /** 출고번호 · 출고순번 — 삭제 키 */
  insrlNo: string;
  insrlSeq: number;
  /** 실제 출고일자 */
  inaudDt?: string | null;
  rqstItmNo?: string | null;
  rqstItmSeq?: number | null;
  itmCd?: string | null;
  itmNm?: string | null;
  itmSzNm?: string | null;
  uomCd?: string | null;
  /** 이 회차의 출고수량 (누적이 아니다) */
  inaudQty?: string | number | null;
  locCd?: string | null;
  /** Y 면 마감된 이력 — 삭제할 수 없다 */
  clzFlg?: string | null;
  inaudClzDt?: string | null;
  /** 원 청구일자 */
  rqstDt?: string | null;
  /** 품목분류명 (L-001) */
  itmGrpNm?: string | null;
  rqstItmQty?: string | number | null;
  /** 조회 시점의 현재 잔량 — 같은 청구상세의 회차마다 같은 값이다 */
  rmnQty?: string | number | null;
  rqstItmRsn?: string | null;
  rqstDeptId?: string | null;
  /** 원 청구 요청자 (수불마스터 요청자 `rqstEmpeId` 와 다르다) */
  rqstUsrId?: string | null;
  /** 화면의 비고 — 출고 비고 `inaudRmk` 가 아니다 */
  rqstItmRmk?: string | null;
};

/** `GET /inaud/stock/list` — 품목별 현재고 ([1617] 현재고현황의 품목 목록과 같은 API) */
export type ItemStockItem = {
  itmCd: string;
  /** 현재고수량 — 모든 창고의 합계. 문자열로 온다 */
  itmQty?: string | number | null;
};

export type IssueMasterParams = { fmDt?: string; toDt?: string };

/** 불출일자 기간 — 비우면 전체 기간이다 (청구서와 상관없이 조회, 검수3 #104) */
export type IssueHistoryParams = { fmDt?: string; toDt?: string };

/** `POST /comm/item/out` — 여러 품목을 보내면 출고번호 하나로 묶인다 */
export type IssueBody = {
  rqstItmNo: string;
  inaudDt: string;
  locCd: string;
  /** outQty 는 이번 출고수량 — 1 이상의 정수만 받는다 */
  items: Array<{ rqstItmSeq: number; outQty: number }>;
};

export type IssueResponse = {
  rtnCd?: string;
  rtnMsg?: string;
  insrlNo?: string;
  rqstItmNo?: string;
  outItmCnt?: number;
  totalOutQty?: string;
};

export const issueKeys = {
  all: ["material-request-issue"] as const,
  master: (params: IssueMasterParams) =>
    [...issueKeys.all, "master", params] as const,
  detail: (rqstItmNo: string | null) =>
    [...issueKeys.all, "detail", rqstItmNo ?? ""] as const,
  history: (params: IssueHistoryParams) =>
    [...issueKeys.all, "history", params] as const,
  /** `issueKeys.all` 아래에 두어 출고 · 이력 삭제 뒤에 재고도 같이 다시 받는다 */
  stock: () => [...issueKeys.all, "stock"] as const,
};

/**
 * 출고·이력 삭제는 다른 두 청구 화면의 값도 바꾼다 — 의뢰등록의 수정 가능 여부와
 * 현황의 불출수량·잔량. 탭에 열려 있으면 같이 다시 받게 한다
 * (키는 각 화면 api 의 `requestKeys.all` · `requestStatusKeys.all`).
 */
const RELATED_KEYS = [["material-request"], ["material-request-status"]];

/** 응답 봉투가 `{rtnCd, rtnMsg, data}` 라 목록만 꺼낸다 */
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const data = (body as { data?: unknown }).data;
  return Array.isArray(data) ? (data as T[]) : [];
}

const getIssueMaster = async (params: IssueMasterParams) => {
  // 검색어(search)는 보내지 않는다 — 서버는 부서·요청자 ID 로만 찾아서, 화면에
  // 보이는 이름으로 찾으려면 화면에서 거르는 수밖에 없다
  const response = await apiClient.get<unknown>("/comm/item/out", {
    params: {
      fmDt: params.fmDt || undefined,
      toDt: params.toDt || undefined,
    },
  });
  return unwrapList<IssueMasterItem>(response.data);
};

const getIssueDetail = async (rqstItmNo: string) => {
  const response = await apiClient.get<unknown>("/comm/item/out/detail", {
    params: { rqstItmNo },
  });
  return unwrapList<IssueDetailItem>(response.data);
};

const getIssueHistory = async (params: IssueHistoryParams) => {
  const response = await apiClient.get<unknown>("/comm/item/out/history", {
    params: {
      fmDt: params.fmDt || undefined,
      toDt: params.toDt || undefined,
    },
  });
  return unwrapList<IssueHistoryItem>(response.data);
};

const getItemStock = async () => {
  // chk=Y — 재고가 0 인 품목도 받는다. 빼고 받으면 "0" 과 "모름" 을 구분할 수 없다
  const response = await apiClient.get<unknown>("/inaud/stock/list", {
    params: { chk: "Y" },
  });
  return unwrapList<ItemStockItem>(response.data);
};

export const useIssueMasterQuery = (
  params: IssueMasterParams,
  enabled = true,
) =>
  useQuery<IssueMasterItem[]>({
    queryKey: issueKeys.master(params),
    queryFn: () => getIssueMaster(params),
    enabled,
  });

export const useIssueDetailQuery = (rqstItmNo: string | null) =>
  useQuery<IssueDetailItem[]>({
    queryKey: issueKeys.detail(rqstItmNo),
    queryFn: () => getIssueDetail(rqstItmNo ?? ""),
    enabled: Boolean(rqstItmNo),
  });

/** 품목별 현재고 — 출고 대상 품목의 `현재고` 칸이 쓴다 */
export const useItemStockQuery = (enabled = true) =>
  useQuery<ItemStockItem[]>({
    queryKey: issueKeys.stock(),
    queryFn: getItemStock,
    enabled,
  });

export const useIssueHistoryQuery = (
  params: IssueHistoryParams,
  enabled = true,
) =>
  useQuery<IssueHistoryItem[]>({
    queryKey: issueKeys.history(params),
    queryFn: () => getIssueHistory(params),
    enabled,
  });

/**
 * 출고등록. 같은 요청을 다시 보내면 잔량이 남아 있는 한 별도 출고로 또 들어가므로
 * 자동 재전송하지 않는다 (명세 API ③ — mutation 기본값도 retry 없음).
 * 성공했을 때만 다시 받는다: 실패하면 입력한 수량을 그대로 두어야 한다 (명세 6).
 */
export const useIssueMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: IssueBody) => {
      const response = await apiClient.post<IssueResponse>(
        "/comm/item/out",
        body,
      );
      return response.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: issueKeys.all });
      RELATED_KEYS.forEach((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      );
    },
  });
};

/** 출고이력 상세 1건 삭제 — 서버가 청구 누적출고를 되돌리고 트리거가 재고를 복구한다 */
export const useDeleteIssueHistoryMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (key: { insrlNo: string; insrlSeq: number }) => {
      const response = await apiClient.delete<{
        rtnCd?: string;
        rtnMsg?: string;
      }>("/comm/item/out/history", { params: key });
      return response.data;
    },
    // 실패해도 다시 받는다 — 일부만 지워졌을 수 있다 (명세 API ⑤ 알려진 오류)
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: issueKeys.all });
      RELATED_KEYS.forEach((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      );
    },
  });
};
