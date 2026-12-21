import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deletePurCalClzCancel,
  getPurCalClzDtlList,
  getPurCalClzMstList,
  postPurCalClzClose,
} from "./api.service";
import type {
  PurCalClzCancelParams,
  PurCalClzCloseBody,
  PurCalClzDtlListItem,
  PurCalClzDtlListParams,
  PurCalClzMstListItem,
  PurCalClzMstListParams,
  PurCalClzWriteResult,
} from "./types";

export const purCalClzKeys = {
  all: ["pur-cal-clz"] as const,
  mstList: (params: PurCalClzMstListParams) =>
    [...purCalClzKeys.all, "mst-list", params] as const,
  dtlList: (params: PurCalClzDtlListParams) =>
    [...purCalClzKeys.all, "dtl-list", params] as const,
};

/** 정산년월이 필수라 값이 없으면 조회하지 않는다 */
export const usePurCalClzMstListQuery = (params: PurCalClzMstListParams) => {
  return useQuery<PurCalClzMstListItem[]>({
    queryKey: purCalClzKeys.mstList(params),
    queryFn: () => getPurCalClzMstList(params),
    enabled: Boolean(params.fm_dt?.trim()),
  });
};

/** 정산 내역 — 마스터에서 매입처를 골라야 조회한다 */
export const usePurCalClzDtlListQuery = (
  params: PurCalClzDtlListParams | null,
) => {
  return useQuery<PurCalClzDtlListItem[]>({
    queryKey: purCalClzKeys.dtlList(params ?? { co_no: "", fm_dt: "", clz_flg: "N" }),
    queryFn: () => getPurCalClzDtlList(params as PurCalClzDtlListParams),
    enabled: Boolean(params?.co_no) && Boolean(params?.fm_dt),
  });
};

export const usePurCalClzCloseMutation = () => {
  const qc = useQueryClient();
  return useMutation<PurCalClzWriteResult, Error, PurCalClzCloseBody>({
    mutationFn: (body) => postPurCalClzClose(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: purCalClzKeys.all });
    },
  });
};

export const usePurCalClzCancelMutation = () => {
  const qc = useQueryClient();
  return useMutation<PurCalClzWriteResult, Error, PurCalClzCancelParams>({
    mutationFn: (params) => deletePurCalClzCancel(params),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: purCalClzKeys.all });
    },
  });
};
