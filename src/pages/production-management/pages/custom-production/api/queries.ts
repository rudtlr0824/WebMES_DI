import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { OrderListItem, WorkOrderDtlGridRow } from "../model/types";
import {
  createProdOrderDtl,
  deleteProdOrderDtl,
  getProdOrderDtlList,
  getProdOrderMstList,
  updateProdOrderDtl,
} from "./api.service";
import { mapProdOrderDtlItemToRow, mapProdOrderMstItemToRow } from "./map";
import { customProductionQueryKeys } from "./query-keys";
import type {
  ProdOrderDtlCreateBody,
  ProdOrderDtlDeleteBody,
  ProdOrderDtlListItem,
  ProdOrderDtlListParams,
  ProdOrderMstListItem,
  ProdOrderMstListParams,
  ProdOrderDtlUpdateBody,
} from "./types";

export const useProdOrderMstListQuery = (params: ProdOrderMstListParams) => {
  const enabled =
    Boolean(params.fm_dt?.trim()) && Boolean(params.to_dt?.trim());
  return useQuery<ProdOrderMstListItem[], Error, OrderListItem[]>({
    queryKey: customProductionQueryKeys.prodOrderMstList(params),
    queryFn: () => getProdOrderMstList(params),
    select: (items) => items.map(mapProdOrderMstItemToRow),
    enabled,
  });
};

export const useProdOrderDtlListQuery = (params: ProdOrderDtlListParams | null) => {
  const enabled =
    params != null &&
    Boolean(params.sl_rlse_no?.trim()) &&
    Number.isFinite(params.sl_rlse_seq);
  return useQuery<ProdOrderDtlListItem[], Error, WorkOrderDtlGridRow[]>({
    queryKey:
      params != null
        ? customProductionQueryKeys.prodOrderDtlList(params)
        : [...customProductionQueryKeys.all, "prod-order-dtl-list", "idle"],
    queryFn: () => getProdOrderDtlList(params!),
    select: (items) => items.map((row, i) => mapProdOrderDtlItemToRow(row, i)),
    enabled,
  });
};

export const useCreateProdOrderDtlMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ProdOrderDtlCreateBody) => createProdOrderDtl(body),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: customProductionQueryKeys.prodOrderDtlList({
          sl_rlse_no: variables.sl_rlse_no,
          sl_rlse_seq: variables.sl_rlse_seq,
        }),
      });
    },
  });
};

/** 수정·삭제는 어느 수주 줄의 목록인지 몰라도 되게 작업지시 목록 전체를 다시 받는다 */
const invalidateProdOrderDtlLists = (
  queryClient: ReturnType<typeof useQueryClient>,
) =>
  queryClient.invalidateQueries({
    queryKey: [...customProductionQueryKeys.all, "prod-order-dtl-list"],
  });

export const useUpdateProdOrderDtlMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ProdOrderDtlUpdateBody) => updateProdOrderDtl(body),
    onSuccess: () => invalidateProdOrderDtlLists(queryClient),
  });
};

export const useDeleteProdOrderDtlMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ProdOrderDtlDeleteBody) => deleteProdOrderDtl(body),
    onSuccess: () => invalidateProdOrderDtlLists(queryClient),
  });
};
