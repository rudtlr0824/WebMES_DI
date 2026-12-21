import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  approveSalesReturn,
  cancelSalesReturn,
  getSalesReturnApprovalList,
  getSalesReturnIgsList,
  getSalesReturnRegList,
  getSalesReturnStatusList,
  insertSalesReturn,
  undoSalesReturnApproval,
  updateSalesReturn,
} from "./api.service";
import { salesReturnQueryKeys } from "./query-keys";
import type {
  SalesReturnApprovalListParams,
  SalesReturnIgsListParams,
  SalesReturnInsertRequest,
  SalesReturnRegListParams,
  SalesReturnStatusListParams,
  SalesReturnUpdateRequest,
} from "../model/types";

/** 반품일자 기간이 다 정해져야 조회한다 */
export const useSalesReturnStatusList = (params: SalesReturnStatusListParams) =>
  useQuery({
    queryKey: salesReturnQueryKeys.statusList(params),
    queryFn: () => getSalesReturnStatusList(params),
    enabled: Boolean(params.fmDt && params.toDt),
  });

/** 반품할 판매출고 — 출고일자 기간이 다 정해져야 조회한다 */
export const useSalesReturnIgsList = (params: SalesReturnIgsListParams) =>
  useQuery({
    queryKey: salesReturnQueryKeys.igsList(params),
    queryFn: () => getSalesReturnIgsList(params),
    enabled: Boolean(params.fmDt && params.toDt),
  });

/** 고른 출고의 반품 — 출고마다 따로 캐시해 늦게 온 응답이 다른 출고를 덮지 않는다 */
export const useSalesReturnRegList = (params: SalesReturnRegListParams | null) =>
  useQuery({
    queryKey: salesReturnQueryKeys.regList(params ?? { orgInsrlNo: "", orgInsrlSeq: 0 }),
    queryFn: () => getSalesReturnRegList(params!),
    enabled: Boolean(params?.orgInsrlNo),
  });

export type SalesReturnSaveInput = {
  inserts: SalesReturnInsertRequest[];
  updates: { rtnNo: string; rtnSeq: number; body: SalesReturnUpdateRequest }[];
};

/**
 * 저장 — 새 반품은 반품일자별로 한 번씩 등록하고, 고친 승인대기 반품은 한 건씩 수정한다.
 * 끝나면(일부 실패해도) 출고 목록의 수량과 반품 내역을 다시 받는다
 */
export const useSaveSalesReturns = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ inserts, updates }: SalesReturnSaveInput) => {
      for (const body of inserts) await insertSalesReturn(body);
      for (const update of updates) await updateSalesReturn(update);
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: salesReturnQueryKeys.all }),
  });
};

/** 반품 신청 취소 (승인대기만) */
export const useCancelSalesReturns = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (targets: { rtnNo: string; rtnSeq: number }[]) => {
      for (const target of targets) await cancelSalesReturn(target);
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: salesReturnQueryKeys.all }),
  });
};

/** 반품 승인관리 — 반품일자 기간이 다 정해져야 조회한다 */
export const useSalesReturnApprovalList = (params: SalesReturnApprovalListParams) =>
  useQuery({
    queryKey: salesReturnQueryKeys.approvalList(params),
    queryFn: () => getSalesReturnApprovalList(params),
    enabled: Boolean(params.fmDt && params.toDt),
  });

/** 입고승인 (한 건씩 — 일괄 승인 API 는 없다). 끝나면 반품 목록을 모두 다시 받는다 */
export const useApproveSalesReturn = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: approveSalesReturn,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: salesReturnQueryKeys.all }),
  });
};

/** 승인해제 (한 건씩) */
export const useUndoSalesReturnApproval = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: undoSalesReturnApproval,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: salesReturnQueryKeys.all }),
  });
};
