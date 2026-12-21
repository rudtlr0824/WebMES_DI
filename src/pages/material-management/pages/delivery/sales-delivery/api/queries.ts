import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteIgs,
  getIgsDetailList,
  getIgsHistory,
  getIgsMastList,
  insertIgs,
} from "./api.service";
import type {
  IgsDetailListItem,
  IgsHistoryItem,
  IgsMastListItem,
} from "./types";

/** 문서 2026.08.21: 디테일 조회의 공정코드는 `999` 고정 */
export const SALES_ROUT_CD = "999";

export const igsKeys = {
  all: ["sales-delivery"] as const,
  mast: (fmDt: string, toDt: string, coNo: string) =>
    [...igsKeys.all, "mast", fmDt, toDt, coNo] as const,
  detail: (slRlseNo: string) => [...igsKeys.all, "detail", slRlseNo] as const,
  history: (fmDt: string, toDt: string, coNo: string) =>
    [...igsKeys.all, "history", fmDt, toDt, coNo] as const,
};

export const useIgsMastListQuery = (
  fmDt: string,
  toDt: string,
  coNo?: string,
) =>
  useQuery<IgsMastListItem[]>({
    queryKey: igsKeys.mast(fmDt, toDt, coNo ?? ""),
    queryFn: () => getIgsMastList({ fmDt, toDt, coNo: coNo || undefined }),
    enabled: Boolean(fmDt?.trim()) && Boolean(toDt?.trim()),
  });

export const useIgsDetailListQuery = (slRlseNo: string | null) =>
  useQuery<IgsDetailListItem[]>({
    queryKey: igsKeys.detail(slRlseNo ?? ""),
    queryFn: () =>
      getIgsDetailList({
        slRlseNo: slRlseNo as string,
        routCd: SALES_ROUT_CD,
      }),
    enabled: Boolean(slRlseNo),
  });

/** 판매출고 내역 팝업 — 열려 있고 기간이 있을 때만 부른다 */
export const useIgsHistoryQuery = (
  fmDt: string,
  toDt: string,
  coNo: string,
  enabled: boolean,
) =>
  useQuery<IgsHistoryItem[]>({
    queryKey: igsKeys.history(fmDt, toDt, coNo),
    queryFn: () => getIgsHistory({ fmDt, toDt, coNo: coNo || undefined }),
    enabled: enabled && Boolean(fmDt?.trim()) && Boolean(toDt?.trim()),
  });

/** 등록하면 잔여수량이 달라지므로 이 화면의 질의를 통째로 무효화한다 */
export const useInsertIgsMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: insertIgs,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: igsKeys.all }),
  });
};

/** 내역을 지우면 잔여수량이 돌아오므로 등록과 같이 화면 질의를 통째로 무효화한다 */
export const useDeleteIgsMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteIgs,
    onSettled: () => queryClient.invalidateQueries({ queryKey: igsKeys.all }),
  });
};
