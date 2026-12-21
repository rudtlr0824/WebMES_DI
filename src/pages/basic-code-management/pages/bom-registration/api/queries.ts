import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getRoutList } from "@/entities/rout/api/api.service";
import {
  getBomList,
  getBomDtlList,
  insertBom,
  updateBom,
  deleteBom,
  getItemListByClass,
} from "./api.service";
import { bomQueryKeys } from "./query-keys";
import type {
  BomInsertPayload,
  BomUpdatePayload,
  BomDeleteParams,
} from "./types";

/**
 * 분류별 품번 목록 (상위품번 / 품번 콤보).
 * 분류가 "전체"(빈 값)면 분류 조건 없이 전 품번을 부른다 — 그래서 enabled 로
 * 막지 않는다.
 */
export const useItemListByClassQuery = (clssCd: string | null) => {
  const code = clssCd?.trim() ?? "";
  return useQuery({
    queryKey: [...bomQueryKeys.all, "item-list", code],
    queryFn: () => getItemListByClass(code),
  });
};

/** 공정 목록 (공정 콤보) */
export const useRoutListQuery = () => {
  return useQuery({
    queryKey: [...bomQueryKeys.all, "rout-list"],
    queryFn: getRoutList,
  });
};

/** 다단계 BOM 목록 — assyCd(상위품번)가 있을 때만 조회 */
export const useBomListQuery = (assyCd: string | null) => {
  const code = assyCd?.trim() ?? "";
  return useQuery({
    queryKey: bomQueryKeys.list(code),
    queryFn: () => getBomList(code),
    enabled: Boolean(code),
  });
};

/** 품목 목록 — 선택한 BOM 행의 assyCd가 있을 때만 조회 */
export const useBomDtlQuery = (assyCd: string | null) => {
  const code = assyCd?.trim() ?? "";
  return useQuery({
    queryKey: bomQueryKeys.dtl(code),
    queryFn: () => getBomDtlList(code),
    enabled: Boolean(code),
  });
};

export const useInsertBomMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: BomInsertPayload) => insertBom(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: bomQueryKeys.all });
    },
  });
};

export const useUpdateBomMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: BomUpdatePayload) => updateBom(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: bomQueryKeys.all });
    },
  });
};

export const useDeleteBomMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (params: BomDeleteParams) => deleteBom(params),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: bomQueryKeys.all });
    },
  });
};
