import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getSysCodeByClass } from "@/entities/sys-code/api/api.service";
import {
  getItemGroupList,
  getItemGroupDetailList,
  createItemGroup,
  updateItemGroup,
} from "./api.service";
import { itemGroupKeys } from "./query-keys";
import type { ItemGroupWritePayload } from "./types";

/**
 * 대분류 전체 목록.
 * GET /cd/item-group 은 itmGrpClssCd(그룹구분)별로만 반환하므로,
 * 시스템분류코드 L-001 의 모든 그룹구분에 대해 조회 후 합친다.
 */
export const useItemGroupMajorQuery = () => {
  return useQuery({
    queryKey: itemGroupKeys.majorList("ALL"),
    queryFn: async () => {
      const codes = await getSysCodeByClass("L-001");
      const clssCodes = codes
        .map((c) => c.clssCd)
        .filter((cd): cd is string => Boolean(cd));
      const lists = await Promise.all(
        clssCodes.map((cd) => getItemGroupList(cd)),
      );
      return lists.flat();
    },
  });
};

/** 중분류 목록 (선택 대분류 기준) */
export const useItemGroupMiddleQuery = (
  n1stItmGrpCd: string | null,
  clssCd: string,
) => {
  const n1st = n1stItmGrpCd?.trim() ?? "";
  return useQuery({
    queryKey: itemGroupKeys.middleList(n1st, clssCd),
    queryFn: () => getItemGroupDetailList(n1st, clssCd),
    enabled: Boolean(n1st),
  });
};

export const useCreateItemGroupMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ItemGroupWritePayload) => createItemGroup(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: itemGroupKeys.all });
    },
  });
};

export const useUpdateItemGroupMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ItemGroupWritePayload) => updateItemGroup(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: itemGroupKeys.all });
    },
  });
};
