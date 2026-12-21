import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deletePurPrcMtrlDtl,
  getCoCallList,
  getPurPrcMtrlDtlList,
  getPurPrcMtrlMstList,
  postPurPrcMtrlDtl,
  putPurPrcMtrlDtl,
} from "./api.service";
import type {
  CoCallItem,
  PurPrcMtrlDtlDeleteParams,
  PurPrcMtrlDtlInsertBody,
  PurPrcMtrlDtlKey,
  PurPrcMtrlDtlListItem,
  PurPrcMtrlDtlListParams,
  PurPrcMtrlDtlUpdateBody,
  PurPrcMtrlMstListItem,
  PurPrcMtrlMstListParams,
  PurPrcWriteResult,
} from "./types";

export const purPrcMtrlKeys = {
  all: ["pur-prc-mtrl"] as const,
  mstList: (params: PurPrcMtrlMstListParams) =>
    [...purPrcMtrlKeys.all, "mst-list", params] as const,
  dtlList: (params: PurPrcMtrlDtlListParams) =>
    [...purPrcMtrlKeys.all, "dtl-list", params] as const,
  coCall: () => [...purPrcMtrlKeys.all, "co-call"] as const,
};

export const useCoCallListQuery = () =>
  useQuery<CoCallItem[]>({
    queryKey: purPrcMtrlKeys.coCall(),
    queryFn: getCoCallList,
  });

export const usePurPrcMtrlMstListQuery = (
  params: PurPrcMtrlMstListParams = {},
) => {
  return useQuery<PurPrcMtrlMstListItem[]>({
    queryKey: purPrcMtrlKeys.mstList(params),
    queryFn: () => getPurPrcMtrlMstList(params),
  });
};

/** 단가 이력 — 마스터에서 품목을 골라야 조회한다 */
export const usePurPrcMtrlDtlListQuery = (
  params: PurPrcMtrlDtlListParams | null,
) => {
  const itmCd = params?.itm_cd ?? "";
  return useQuery<PurPrcMtrlDtlListItem[]>({
    queryKey: purPrcMtrlKeys.dtlList(params ?? { itm_cd: "" }),
    queryFn: () => getPurPrcMtrlDtlList(params as PurPrcMtrlDtlListParams),
    enabled: Boolean(itmCd),
  });
};

export const usePurPrcMtrlDtlInsertMutation = () => {
  const qc = useQueryClient();
  return useMutation<PurPrcWriteResult, Error, PurPrcMtrlDtlInsertBody>({
    mutationFn: (body) => postPurPrcMtrlDtl(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: purPrcMtrlKeys.all });
    },
  });
};

export const usePurPrcMtrlDtlUpdateMutation = () => {
  const qc = useQueryClient();
  return useMutation<
    PurPrcWriteResult,
    Error,
    { key: PurPrcMtrlDtlKey; body: PurPrcMtrlDtlUpdateBody }
  >({
    mutationFn: ({ key, body }) => putPurPrcMtrlDtl(key, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: purPrcMtrlKeys.all });
    },
  });
};

export const usePurPrcMtrlDtlDeleteMutation = () => {
  const qc = useQueryClient();
  return useMutation<PurPrcWriteResult, Error, PurPrcMtrlDtlDeleteParams>({
    mutationFn: (params) => deletePurPrcMtrlDtl(params),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: purPrcMtrlKeys.all });
    },
  });
};
