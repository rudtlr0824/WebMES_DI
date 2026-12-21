import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { MasterListRowItem, OrderRegistryItem } from "../model/types";
import {
  deleteSlDtl,
  deleteSlMst,
  getSlDtlList,
  getSlMstList,
  insertSlDtl,
  insertSlMst,
  updateSlDtl,
  updateSlMst,
} from "./api.service";
import { mapSlDtlItemToRow, mapSlMstItemToRow } from "./map";
import { orderRegistrationKeys } from "./query-keys";
import type {
  SlDtlInsertBody,
  SlDtlListItem,
  SlDtlUpdateBody,
  SlMstInsertBody,
  SlMstListItem,
  SlMstListParams,
  SlMstUpdateBody,
} from "./types";

// ─── Master queries ────────────────────────────────────────────────────────

export const useSlMstListQuery = (params: SlMstListParams) => {
  const enabled =
    Boolean(params.fm_dt?.trim()) && Boolean(params.to_dt?.trim());
  return useQuery<SlMstListItem[], Error, MasterListRowItem[]>({
    queryKey: orderRegistrationKeys.masterList(params),
    queryFn: () => getSlMstList(params),
    select: (items) => items.map((item, i) => mapSlMstItemToRow(item, i)),
    enabled,
  });
};

export const useInsertSlMstMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SlMstInsertBody) => insertSlMst(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderRegistrationKeys.all });
    },
  });
};

export const useUpdateSlMstMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      slRlseNo,
      body,
    }: {
      slRlseNo: string;
      body: SlMstUpdateBody;
    }) => updateSlMst(slRlseNo, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderRegistrationKeys.all });
    },
  });
};

export const useDeleteSlMstMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (slRlseNo: string) => deleteSlMst(slRlseNo),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderRegistrationKeys.all });
    },
  });
};

// ─── Detail queries ────────────────────────────────────────────────────────

export const useSlDtlListQuery = (slRlseNo: string | null) => {
  const enabled = Boolean(slRlseNo?.trim());
  return useQuery<SlDtlListItem[], Error, OrderRegistryItem[]>({
    queryKey:
      slRlseNo != null
        ? orderRegistrationKeys.detailList(slRlseNo)
        : [...orderRegistrationKeys.all, "dtl-list", "idle"],
    queryFn: () => getSlDtlList(slRlseNo!),
    select: (items) => items.map((item, i) => mapSlDtlItemToRow(item, i)),
    enabled,
  });
};

export const useInsertSlDtlMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SlDtlInsertBody) => insertSlDtl(body),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: orderRegistrationKeys.detailList(variables.sl_rlse_no),
      });
    },
  });
};

export const useUpdateSlDtlMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      slRlseNo,
      slRlseSeq,
      body,
    }: {
      slRlseNo: string;
      slRlseSeq: number;
      body: SlDtlUpdateBody;
    }) => updateSlDtl(slRlseNo, slRlseSeq, body),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: orderRegistrationKeys.detailList(variables.slRlseNo),
      });
    },
  });
};

export const useDeleteSlDtlMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      slRlseNo,
      slRlseSeq,
    }: {
      slRlseNo: string;
      slRlseSeq: number;
    }) => deleteSlDtl(slRlseNo, slRlseSeq),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: orderRegistrationKeys.detailList(variables.slRlseNo),
      });
    },
  });
};
