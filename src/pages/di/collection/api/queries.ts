import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteCltBil,
  getCltBilDetail,
  getCltBilList,
  getCltBilMstList,
  getCltStatusCoMonthList,
  getCltStatusHistory,
  getCltStatusOrderList,
  getCltStatusSummary,
  insertCltBil,
  updateCltBil,
} from "./api.service";
import { collectionQueryKeys } from "./query-keys";
import type {
  CltBilDeleteRequest,
  CltBilListParams,
  CltBilMstListParams,
  CltStatusParams,
} from "./types";

/** 수주 목록 — 수주일자 기간이 다 정해져야 조회한다 */
export const useCltBilMstList = (params: CltBilMstListParams) =>
  useQuery({
    refetchOnMount: "always",
    queryKey: collectionQueryKeys.mstList(params),
    queryFn: () => getCltBilMstList(params),
    enabled: Boolean(params.fmDt && params.toDt),
  });

/** 수금 내역 — 수금일자 기간이 다 정해져야 조회한다 */
export const useCltBilList = (params: CltBilListParams) =>
  useQuery({
    refetchOnMount: "always",
    queryKey: collectionQueryKeys.list(params),
    queryFn: () => getCltBilList(params),
    enabled: Boolean(params.fmDt && params.toDt),
  });

/** 고른 수금 한 건 — 수금번호마다 따로 캐시해 늦게 온 응답이 다른 수금을 덮지 않는다 */
export const useCltBilDetail = (
  target: { cltBilNo: string; areaCd: string } | null,
) =>
  useQuery({
    refetchOnMount: "always",
    queryKey: collectionQueryKeys.detail(
      target?.cltBilNo ?? "",
      target?.areaCd ?? "",
    ),
    queryFn: () => getCltBilDetail(target!.cltBilNo, target!.areaCd),
    enabled: Boolean(target?.cltBilNo && target?.areaCd),
  });

/** 저장 · 삭제 뒤에는 수주 목록(미수잔액)과 수금 내역 · 상세를 모두 다시 받는다 */
const useInvalidateCollections = () => {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: collectionQueryKeys.all });
};

export const useInsertCltBil = () => {
  const invalidate = useInvalidateCollections();
  return useMutation({ mutationFn: insertCltBil, onSuccess: invalidate });
};

export const useUpdateCltBil = () => {
  const invalidate = useInvalidateCollections();
  return useMutation({ mutationFn: updateCltBil, onSuccess: invalidate });
};

/** 여러 건을 고르면 한 건씩 차례로 지운다 (API 는 한 번에 한 건) */
export const useDeleteCltBils = () => {
  const invalidate = useInvalidateCollections();
  return useMutation({
    mutationFn: async (targets: CltBilDeleteRequest[]) => {
      for (const target of targets) await deleteCltBil(target);
    },
    onSettled: invalidate,
  });
};

/* ---------- [1305] 수금현황 — 조건마다 따로 캐시해 늦게 온 응답이 새 결과를 덮지 않는다 ---------- */

/** 조회 전(null)에는 부르지 않는다 */
export const useCltStatusSummary = (params: CltStatusParams | null) =>
  useQuery({
    refetchOnMount: "always",
    queryKey: collectionQueryKeys.statusSummary(params ?? { ym: "" }),
    queryFn: () => getCltStatusSummary(params!),
    enabled: Boolean(params?.ym),
  });

export const useCltStatusCoMonthList = (params: CltStatusParams | null) =>
  useQuery({
    refetchOnMount: "always",
    queryKey: collectionQueryKeys.statusCoMonth(params ?? { ym: "" }),
    queryFn: () => getCltStatusCoMonthList(params!),
    enabled: Boolean(params?.ym),
  });

/** 거래처를 골라야 부른다 (coNo 필수로 쓴다) */
export const useCltStatusOrderList = (params: CltStatusParams | null) =>
  useQuery({
    refetchOnMount: "always",
    queryKey: collectionQueryKeys.statusOrders(params ?? { ym: "" }),
    queryFn: () => getCltStatusOrderList(params!),
    enabled: Boolean(params?.ym && params.coNo),
  });

export const useCltStatusHistory = (slRlseNo: string | null, ym: string) =>
  useQuery({
    refetchOnMount: "always",
    queryKey: collectionQueryKeys.statusHistory(slRlseNo ?? "", ym),
    queryFn: () => getCltStatusHistory(slRlseNo!, ym),
    enabled: Boolean(slRlseNo && ym),
  });
