import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { BaseResponse } from "@/shared/types/base-response";
import type {
  ManInaudSaveBody,
  ManJbDeleteParams,
  ManJbInsertBody,
  ManJbMaterial,
  ManJbMaterialHistory,
  ManJbMaterialHistoryParams,
  ManJbMaterialListParams,
  ManJbPerformanceHistory,
  ManJbPerformanceHistoryParams,
  ManJbRoute,
  ManJbRouteListParams,
  ManJbUpdateBody,
  ManProdBadCreateBody,
  ManProdBadDeleteBody,
  ManProdBadRow,
  ManProdBadUpdateBody,
  ManProdIdleCreateBody,
  ManProdIdleDeleteBody,
  ManProdIdleRow,
  ManProdIdleUpdateBody,
  ManProdListResponse,
  ManProdMoldCreateBody,
  ManProdMoldDeleteBody,
  ManProdMoldRow,
  ManProdMoldUpdateBody,
  ManProdStatusListParams,
} from "../model/types";
import {
  createManProdBad,
  createManProdIdle,
  createManProdMold,
  deleteManJb,
  deleteManProdBad,
  deleteManProdIdle,
  deleteManProdMold,
  getManJbMaterialHistory,
  getManJbMaterialList,
  getManJbPerformanceHistory,
  getManJbRouteList,
  getManProdBadList,
  getManProdIdleList,
  getManProdMoldList,
  insertManJb,
  saveManInaud,
  updateManJb,
  updateManProdBad,
  updateManProdIdle,
  updateManProdMold,
} from "./api.service";
import { queryKeys } from "./query-keys";

const normalizeParams = (
  params: ManJbRouteListParams,
): ManJbRouteListParams => ({
  prodOrdNo: params.prodOrdNo.trim(),
  procLotNo: params.procLotNo?.trim() || undefined,
});

const normalizePerformanceHistoryParams = (
  params: ManJbPerformanceHistoryParams,
): ManJbPerformanceHistoryParams => ({
  prodOrdNo: params.prodOrdNo.trim(),
  routCd: params.routCd.trim(),
  procLotNo: params.procLotNo?.trim() || undefined,
});

const normalizeMaterialListParams = (
  params: ManJbMaterialListParams,
): ManJbMaterialListParams => ({
  lotDivNo: params.lotDivNo.trim(),
});

const normalizeMaterialHistoryParams = (
  params: ManJbMaterialHistoryParams,
): ManJbMaterialHistoryParams => ({
  ordNo: params.ordNo.trim(),
});

export const useManJbRouteList = (params: ManJbRouteListParams) => {
  const normalizedParams = normalizeParams(params);

  return useQuery<BaseResponse<ManJbRoute[]>, Error, ManJbRoute[]>({
    queryKey: queryKeys.routeList(normalizedParams),
    queryFn: () => getManJbRouteList(normalizedParams),
    enabled: Boolean(normalizedParams.prodOrdNo),
    select: (data) => data.data ?? [],
  });
};

export const useManJbMaterialList = (params: ManJbMaterialListParams) => {
  const normalizedParams = normalizeMaterialListParams(params);

  return useQuery<BaseResponse<ManJbMaterial[]>, Error, ManJbMaterial[]>({
    queryKey: queryKeys.materialList(normalizedParams),
    queryFn: () => getManJbMaterialList(normalizedParams),
    enabled: Boolean(normalizedParams.lotDivNo),
    select: (data) => data.data ?? [],
  });
};

type UseManJbMaterialHistoryOpts = {
  enabled?: boolean;
};

export const useManJbMaterialHistory = (
  params: ManJbMaterialHistoryParams,
  options?: UseManJbMaterialHistoryOpts,
) => {
  const normalizedParams = normalizeMaterialHistoryParams(params);

  return useQuery<
    BaseResponse<ManJbMaterialHistory[]>,
    Error,
    ManJbMaterialHistory[]
  >({
    queryKey: queryKeys.materialHistory(normalizedParams),
    queryFn: () => getManJbMaterialHistory(normalizedParams),
    enabled:
      (options?.enabled ?? true) && Boolean(normalizedParams.ordNo),
    select: (data) => data.data ?? [],
  });
};

export const useManJbPerformanceHistory = (
  params: ManJbPerformanceHistoryParams,
) => {
  const normalizedParams = normalizePerformanceHistoryParams(params);
console.log(normalizedParams);

  return useQuery<
    BaseResponse<ManJbPerformanceHistory[]>,
    Error,
    ManJbPerformanceHistory[]
  >({
    queryKey: queryKeys.performanceHistory(normalizedParams),
    queryFn: () => getManJbPerformanceHistory(normalizedParams),
    enabled: Boolean(normalizedParams.prodOrdNo && normalizedParams.routCd),
    select: (data) => data.data ?? [],
  });
};

export const useInsertManJbMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ManJbInsertBody) => insertManJb(body),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [...queryKeys.all, "performance-history"],
      });
    },
  });
};

export const useUpdateManJbMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ManJbUpdateBody) => updateManJb(body),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [...queryKeys.all, "performance-history"],
      });
    },
  });
};

export const useSaveManInaudMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ManInaudSaveBody) => saveManInaud(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.all });
    },
  });
};

export const useDeleteManJbMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: ManJbDeleteParams) => deleteManJb(params),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [...queryKeys.all, "performance-history"],
      });
    },
  });
};

// ─── Bad (불량현황) ────────────────────────────────────────────────────────────

type UseManProdListOpts = { enabled?: boolean };

export const useManProdBadList = (
  params: ManProdStatusListParams,
  options?: UseManProdListOpts,
) =>
  useQuery<ManProdListResponse<ManProdBadRow>, Error, ManProdBadRow[]>({
    queryKey: queryKeys.badList(params),
    queryFn: () => getManProdBadList(params),
    enabled: (options?.enabled ?? true) && Boolean(params.procLotNo),
    select: (data) => data.items ?? [],
  });

export const useCreateManProdBadMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ManProdBadCreateBody) => createManProdBad(body),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.badList({ procLotNo: vars.proc_lot_no }),
      });
    },
  });
};

export const useUpdateManProdBadMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ManProdBadUpdateBody) => updateManProdBad(body),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.badList({ procLotNo: vars.proc_lot_no }),
      });
    },
  });
};

export const useDeleteManProdBadMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ManProdBadDeleteBody) => deleteManProdBad(body),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.badList({ procLotNo: vars.proc_lot_no }),
      });
    },
  });
};

// ─── Idle (비가동현황) ─────────────────────────────────────────────────────────

export const useManProdIdleList = (
  params: ManProdStatusListParams,
  options?: UseManProdListOpts,
) =>
  useQuery<ManProdListResponse<ManProdIdleRow>, Error, ManProdIdleRow[]>({
    queryKey: queryKeys.idleList(params),
    queryFn: () => getManProdIdleList(params),
    enabled: (options?.enabled ?? true) && Boolean(params.procLotNo),
    select: (data) => data.items ?? [],
  });

export const useCreateManProdIdleMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ManProdIdleCreateBody) => createManProdIdle(body),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.idleList({ procLotNo: vars.proc_lot_no }),
      });
    },
  });
};

export const useUpdateManProdIdleMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ManProdIdleUpdateBody) => updateManProdIdle(body),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.idleList({ procLotNo: vars.proc_lot_no }),
      });
    },
  });
};

export const useDeleteManProdIdleMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ManProdIdleDeleteBody) => deleteManProdIdle(body),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.idleList({ procLotNo: vars.proc_lot_no }),
      });
    },
  });
};

// ─── Mold (금형점검현황) ───────────────────────────────────────────────────────

export const useManProdMoldList = (
  params: ManProdStatusListParams,
  options?: UseManProdListOpts,
) =>
  useQuery<ManProdListResponse<ManProdMoldRow>, Error, ManProdMoldRow[]>({
    queryKey: queryKeys.moldList(params),
    queryFn: () => getManProdMoldList(params),
    enabled: (options?.enabled ?? true) && Boolean(params.procLotNo),
    select: (data) => data.items ?? [],
  });

export const useCreateManProdMoldMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ManProdMoldCreateBody) => createManProdMold(body),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.moldList({ procLotNo: vars.proc_lot_no }),
      });
    },
  });
};

export const useUpdateManProdMoldMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ManProdMoldUpdateBody) => updateManProdMold(body),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.moldList({ procLotNo: vars.proc_lot_no }),
      });
    },
  });
};

export const useDeleteManProdMoldMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ManProdMoldDeleteBody) => deleteManProdMold(body),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.moldList({ procLotNo: vars.proc_lot_no }),
      });
    },
  });
};
