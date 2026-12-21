import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createSysCode,
  createSysCodeDetail,
  getSysCodeByClass,
  getSysCodeList,
  getSysCodeDetail,
  updateSysCode,
  updateSysCodeDetail,
} from "./api.service";
import { queryKeys } from "./query-keys";
import type { SysCodeDetailPayload, SysCodePayload } from "../model/types";

export const useSysCodeList = () => {
  return useQuery({
    queryKey: queryKeys.list(),
    queryFn: () => getSysCodeList(),
  });
};

export const useSysCodeDetail = (clssTpCd: string | null) => {
  return useQuery({
    queryKey: queryKeys.detail(clssTpCd ?? ""),
    queryFn: () => getSysCodeDetail(clssTpCd!),
    enabled: Boolean(clssTpCd?.trim()),
  });
};

export const useSysCodeByClass = (clssTpCd: string | null) => {
  return useQuery({
    queryKey: queryKeys.byClass(clssTpCd ?? ""),
    queryFn: () => getSysCodeByClass(clssTpCd!),
    enabled: Boolean(clssTpCd?.trim()),
  });
};

export const useCreateSysCode = (options?: { onSuccess?: () => void }) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SysCodePayload) => createSysCode(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.list() });
      options?.onSuccess?.();
    },
  });
};

export const useUpdateSysCode = (options?: { onSuccess?: () => void }) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SysCodePayload) => updateSysCode(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.list() });
      options?.onSuccess?.();
    },
  });
};

export const useCreateSysCodeDetail = (options?: {
  onSuccess?: (clssTpCd: string) => void;
}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SysCodeDetailPayload) => createSysCodeDetail(payload),
    onSuccess: async (_response, payload) => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.detail(payload.clssTpCd),
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.byClass(payload.clssTpCd),
      });
      options?.onSuccess?.(payload.clssTpCd);
    },
  });
};

export const useUpdateSysCodeDetail = (options?: {
  onSuccess?: (clssTpCd: string) => void;
}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SysCodeDetailPayload) => updateSysCodeDetail(payload),
    onSuccess: async (_response, payload) => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.detail(payload.clssTpCd),
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.byClass(payload.clssTpCd),
      });
      options?.onSuccess?.(payload.clssTpCd);
    },
  });
};
