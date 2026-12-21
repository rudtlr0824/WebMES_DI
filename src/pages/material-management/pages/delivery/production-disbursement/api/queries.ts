import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteIgf,
  getIgfList,
  getMrpList,
  getWorkOrderList,
  insertIgf,
  updateIgf,
} from "./api.service";
import type { IgfListItem, MrpListItem, WorkOrderItem } from "./types";

export const prodDisbKeys = {
  all: ["production-disbursement"] as const,
  workOrders: (fmDt: string, toDt: string) =>
    [...prodDisbKeys.all, "work-orders", fmDt, toDt] as const,
  igf: (lotDivNo: string) => [...prodDisbKeys.all, "igf", lotDivNo] as const,
  mrp: (ordNo: string, ordSeq: number) =>
    [...prodDisbKeys.all, "mrp", ordNo, ordSeq] as const,
};

/** 조회단 — 기간이 정해져야 부른다 (기간이 바뀌면 목록이 다시 채워진다) */
export const useWorkOrderListQuery = (fmDt: string, toDt: string) =>
  useQuery<WorkOrderItem[]>({
    queryKey: prodDisbKeys.workOrders(fmDt, toDt),
    queryFn: () => getWorkOrderList({ fm_dt: fmDt, to_dt: toDt }),
    enabled: Boolean(fmDt?.trim()) && Boolean(toDt?.trim()),
  });

export const useIgfListQuery = (lotDivNo: string | null) =>
  useQuery<IgfListItem[]>({
    queryKey: prodDisbKeys.igf(lotDivNo ?? ""),
    queryFn: () => getIgfList(lotDivNo as string),
    enabled: Boolean(lotDivNo),
  });

export const useMrpListQuery = (ordNo: string | null, ordSeq: number | null) =>
  useQuery<MrpListItem[]>({
    queryKey: prodDisbKeys.mrp(ordNo ?? "", ordSeq ?? 0),
    queryFn: () => getMrpList({ ordNo: ordNo as string, ordSeq: ordSeq as number }),
    enabled: Boolean(ordNo) && ordSeq !== null,
  });

/** 상단을 건드리면 하단의 불출수량·잔여수량도 달라지므로 통째로 무효화한다 */
const useIgfMutation = <TBody>(fn: (body: TBody) => Promise<unknown>) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: prodDisbKeys.all }),
  });
};

export const useInsertIgfMutation = () => useIgfMutation(insertIgf);
export const useUpdateIgfMutation = () => useIgfMutation(updateIgf);
export const useDeleteIgfMutation = () => useIgfMutation(deleteIgf);
