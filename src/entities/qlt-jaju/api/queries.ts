import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getQltJajuBarChart,
  getQltJajuCardChart,
  getQltJajuDtlList,
  getQltJajuList,
  getQltJajuWorkList,
  putQltJaju,
  postQltJaju,
} from "./api.service";
import { queryKeys } from "./query-keys";
import type {
  QltJaju,
  QltJajuBarChartItem,
  QltJajuCardChart,
  QltJajuChartParams,
  QltJajuDtl,
  QltJajuDtlParams,
  QltJajuWorkItem,
  QltJajuWorkParams,
  QltJajuWriteResult,
  PutQltJajuBody,
  PostQltJajuBody,
  RequestParams,
} from "../model/types";
import type { BaseResponse } from "@/shared/types/base-response";

export const useQltJajuList = (params?: RequestParams) => {
  return useQuery<BaseResponse<QltJaju[]>, Error, QltJaju[]>({
    queryKey: queryKeys.list(params ?? { fmDt: "", toDt: "" }),
    queryFn: () => getQltJajuList(params),
    select: (data) => data.data ?? [],
  });
};

export const useQltJajuDtlList = (
  params: QltJajuDtlParams,
  options?: { enabled?: boolean },
) => {
  return useQuery<BaseResponse<QltJajuDtl[]>, Error, QltJajuDtl[]>({
    queryKey: queryKeys.dtlList(params),
    queryFn: () => getQltJajuDtlList(params),
    select: (data) => data.data ?? [],
    enabled: options?.enabled,
  });
};

export const useQltJajuSaveMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (bodies: PutQltJajuBody[]) =>
      Promise.all(bodies.map(putQltJaju)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.all });
    },
  });
};

export const useQltJajuInsertMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PostQltJajuBody) => postQltJaju(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.all });
    },
  });
};

/** 자주검사현황 카드 · 도넛 — 기간이 다 정해져야 조회한다 */
export const useQltJajuCardChart = (params: QltJajuChartParams) =>
  useQuery<BaseResponse<QltJajuCardChart>, Error, QltJajuCardChart | null>({
    queryKey: queryKeys.cardChart(params),
    queryFn: () => getQltJajuCardChart(params),
    select: (data) => data.data ?? null,
    enabled: Boolean(params.fmDt && params.toDt),
  });

/** 자주검사현황 월별 막대 */
export const useQltJajuBarChart = (params: QltJajuChartParams) =>
  useQuery<BaseResponse<QltJajuBarChartItem[]>, Error, QltJajuBarChartItem[]>({
    queryKey: queryKeys.barChart(params),
    queryFn: () => getQltJajuBarChart(params),
    select: (data) => data.data ?? [],
    enabled: Boolean(params.fmDt && params.toDt),
  });

/** [1706] 상단 생산실적 — 기간이 다 정해져야 조회한다 */
export const useQltJajuWorkList = (params: QltJajuWorkParams) =>
  useQuery<BaseResponse<QltJajuWorkItem[]>, Error, QltJajuWorkItem[]>({
    queryKey: queryKeys.workList(params),
    queryFn: () => getQltJajuWorkList(params),
    select: (data) => data.data ?? [],
    enabled: Boolean(params.fmDt && params.toDt),
  });

/** 200 이어도 rtnCd 가 OK 가 아니면 저장되지 않은 것 — 서버 문구로 실패시킨다 */
const ensureOk = (result: unknown, fallback: string) => {
  const body = result as QltJajuWriteResult | undefined;
  if (body?.rtnCd !== "OK") throw new Error(body?.rtnMsg?.trim() || fallback);
};

/**
 * [1706] 저장 — 검사실적이 없는 고객품목 그룹을 먼저 만들고(POST, 그룹마다 한 번)
 * 측정값을 모두 보낸다(PUT). 하나라도 NG 면 그 문구로 멈춘다. 끝나면 목록을 다시 받는다
 */
export const useQltJajuRegisterAndSave = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ posts, puts }: { posts: PostQltJajuBody[]; puts: PutQltJajuBody[] }) => {
      for (const body of posts) ensureOk(await postQltJaju(body), "검사실적을 등록하지 못했습니다.");
      for (const body of puts) ensureOk(await putQltJaju(body), "저장하지 못했습니다.");
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.all });
    },
  });
};
