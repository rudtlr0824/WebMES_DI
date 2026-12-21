import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteInaudDtl,
  deleteInaudMast,
  getInaudDtlList,
  getInaudMastList,
  getInaudTmpHistory,
  insertInaudDtl,
  insertInaudMast,
  updateInaudDtl,
  updateInaudMast,
} from "./api.service";
import { inaudKeys } from "./query-keys";
import type {
  InaudDtlDeleteBody,
  InaudDtlInsertBody,
  InaudDtlListItem,
  InaudDtlUpdateBody,
  InaudMastDeleteBody,
  InaudMastInsertBody,
  InaudMastListItem,
  InaudMastListParams,
  InaudMastUpdateBody,
  InaudTmpHistoryItem,
} from "./types";

export const useInaudMastListQuery = (params: InaudMastListParams) => {
  const enabled = Boolean(params.fmDt?.trim()) && Boolean(params.toDt?.trim());
  return useQuery<InaudMastListItem[]>({
    queryKey: inaudKeys.mastList(params),
    queryFn: () => getInaudMastList(params),
    enabled,
  });
};

export const useInaudDtlListQuery = (insrlNo: string | null) => {
  return useQuery<InaudDtlListItem[]>({
    queryKey: inaudKeys.dtlList(insrlNo ?? ""),
    queryFn: () => getInaudDtlList(insrlNo as string),
    enabled: Boolean(insrlNo),
  });
};

/**
 * 상세 목록을 필요할 때 한 번 조회한다 — 마스터를 지우기 전에 내역이
 * 남아 있는지 확인하는 용도 (2-test: 품목 기타입고/기타출고)
 */
export const useFetchInaudDtlList = () => {
  const queryClient = useQueryClient();
  return (insrlNo: string) =>
    queryClient.fetchQuery({
      queryKey: inaudKeys.dtlList(insrlNo),
      queryFn: () => getInaudDtlList(insrlNo),
    });
};

/** 상세를 건드리면 마스터의 최종수정일시도 바뀌므로 `all` 을 통째로 무효화한다 */
const useDtlMutation = <TBody>(fn: (body: TBody) => Promise<unknown>) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: inaudKeys.all });
    },
  });
};

export const useInsertInaudDtlMutation = () =>
  useDtlMutation<InaudDtlInsertBody>(insertInaudDtl);

export const useUpdateInaudDtlMutation = () =>
  useDtlMutation<InaudDtlUpdateBody>(updateInaudDtl);

export const useDeleteInaudDtlMutation = () =>
  useDtlMutation<InaudDtlDeleteBody>(deleteInaudDtl);

/** 마스터를 건드리면 목록과 상세가 모두 바뀔 수 있어 `all` 을 무효화한다 */
export const useInsertInaudMastMutation = () =>
  useDtlMutation<InaudMastInsertBody>(insertInaudMast);

export const useUpdateInaudMastMutation = () =>
  useDtlMutation<InaudMastUpdateBody>(updateInaudMast);

export const useDeleteInaudMastMutation = () =>
  useDtlMutation<InaudMastDeleteBody>(deleteInaudMast);

/**
 * 가입고 내역 (`GET /inaud/tmp/history`) — 기간이 정해져야 부른다.
 * 거래처 목록을 조회 결과에서 만들기 때문에 거래처로는 다시 부르지 않는다.
 */
export const useInaudTmpHistoryQuery = (
  fmDt: string,
  toDt: string,
  enabled = true,
) =>
  useQuery<InaudTmpHistoryItem[]>({
    queryKey: inaudKeys.tmpHistory(fmDt, toDt),
    queryFn: () => getInaudTmpHistory({ fmDt, toDt }),
    enabled: enabled && Boolean(fmDt) && Boolean(toDt),
  });
