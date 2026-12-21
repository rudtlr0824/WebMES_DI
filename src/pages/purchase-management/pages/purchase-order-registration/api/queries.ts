import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deletePurOrdDtl,
  deletePurOrdMst,
  getCoCallList,
  getPurOrdDtlList,
  getPurOrdMstList,
  getPurOrdMstSub,
  postPurOrdDtl,
  postPurOrdMst,
  putPurOrdDtl,
  putPurOrdMst,
} from "./api.service";
import type {
  CoCallItem,
  PurOrdDtlInsertBody,
  PurOrdDtlListItem,
  PurOrdDtlListParams,
  PurOrdDtlUpdateBody,
  PurOrdMstListItem,
  PurOrdMstListParams,
  PurOrdMstSubItem,
  PurOrdMstWriteBody,
  PurOrdWriteResult,
} from "./types";

export const purOrdKeys = {
  all: ["pur-ord"] as const,
  mastList: (params: PurOrdMstListParams) =>
    [...purOrdKeys.all, "mst-list", params] as const,
  mstSub: (purOrdNo: string) =>
    [...purOrdKeys.all, "mst-sub", purOrdNo] as const,
  dtlList: (params: PurOrdDtlListParams) =>
    [...purOrdKeys.all, "dtl-list", params] as const,
  coCall: () => [...purOrdKeys.all, "co-call"] as const,
};

export const usePurOrdMstListQuery = (params: PurOrdMstListParams) => {
  const enabled =
    Boolean(params.fm_dt?.trim()) && Boolean(params.to_dt?.trim());
  return useQuery<PurOrdMstListItem[]>({
    queryKey: purOrdKeys.mastList(params),
    queryFn: () => getPurOrdMstList(params),
    enabled,
  });
};

/** 상세 정보 폼 — 마스터 행을 골라야 조회한다 */
export const usePurOrdMstSubQuery = (purOrdNo: string | null) => {
  return useQuery<PurOrdMstSubItem | null>({
    queryKey: purOrdKeys.mstSub(purOrdNo ?? ""),
    queryFn: () => getPurOrdMstSub(purOrdNo as string),
    enabled: Boolean(purOrdNo),
  });
};

/** 상세 정보 폼의 `매입처` 옵션 */
export const useCoCallListQuery = () => {
  return useQuery<CoCallItem[]>({
    queryKey: purOrdKeys.coCall(),
    queryFn: getCoCallList,
  });
};

export const usePurOrdMstInsertMutation = () => {
  const qc = useQueryClient();
  return useMutation<PurOrdWriteResult, Error, PurOrdMstWriteBody>({
    mutationFn: (body) => postPurOrdMst(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: purOrdKeys.all });
    },
  });
};

export const usePurOrdMstUpdateMutation = () => {
  const qc = useQueryClient();
  return useMutation<
    PurOrdWriteResult,
    Error,
    { purOrdNo: string; body: PurOrdMstWriteBody }
  >({
    mutationFn: ({ purOrdNo, body }) => putPurOrdMst(purOrdNo, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: purOrdKeys.all });
    },
  });
};

export const usePurOrdMstDeleteMutation = () => {
  const qc = useQueryClient();
  return useMutation<PurOrdWriteResult, Error, string>({
    mutationFn: (purOrdNo) => deletePurOrdMst(purOrdNo),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: purOrdKeys.all });
    },
  });
};

/** 매입처코드가 필수라 마스터 행을 고르기 전에는 조회하지 않는다 */
export const usePurOrdDtlListQuery = (
  params: Partial<PurOrdDtlListParams> | null,
) => {
  const purOrdNo = params?.pur_ord_no ?? "";
  const purCoCd = params?.pur_co_cd ?? "";
  return useQuery<PurOrdDtlListItem[]>({
    queryKey: purOrdKeys.dtlList({
      pur_ord_no: purOrdNo,
      pur_co_cd: purCoCd,
    }),
    queryFn: () =>
      getPurOrdDtlList({ pur_ord_no: purOrdNo, pur_co_cd: purCoCd }),
    enabled: Boolean(purOrdNo) && Boolean(purCoCd),
  });
};

export const usePurOrdDtlInsertMutation = () => {
  const qc = useQueryClient();
  return useMutation<PurOrdWriteResult, Error, PurOrdDtlInsertBody>({
    mutationFn: (body) => postPurOrdDtl(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: purOrdKeys.all });
    },
  });
};

export const usePurOrdDtlUpdateMutation = () => {
  const qc = useQueryClient();
  return useMutation<
    PurOrdWriteResult,
    Error,
    { purOrdNo: string; purOrdSeq: number; body: PurOrdDtlUpdateBody }
  >({
    mutationFn: ({ purOrdNo, purOrdSeq, body }) =>
      putPurOrdDtl(purOrdNo, purOrdSeq, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: purOrdKeys.all });
    },
  });
};

export const usePurOrdDtlDeleteMutation = () => {
  const qc = useQueryClient();
  return useMutation<
    PurOrdWriteResult,
    Error,
    { purOrdNo: string; purOrdSeq: number }
  >({
    mutationFn: ({ purOrdNo, purOrdSeq }) =>
      deletePurOrdDtl(purOrdNo, purOrdSeq),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: purOrdKeys.all });
    },
  });
};
