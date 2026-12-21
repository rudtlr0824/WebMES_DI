import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { BaseResponse } from "@/shared/types/base-response";
import {
  deleteQltTmpBad,
  getQltTmpBadList,
  getQltTmpList,
  insertQltTmpBad,
  updateQltTmp,
  updateQltTmpBad,
} from "./api.service";
import { queryKeys } from "./query-keys";
import type {
  QltTmpBadKey,
  QltTmpBadListItem,
  QltTmpBadListParams,
  QltTmpBadWriteRequest,
  QltTmpListItem,
  QltTmpListParams,
  QltTmpUpdateRequest,
} from "../model/types";

/** 기간이 다 정해져야 조회한다 (세 값 모두 필수) */
export const useQltTmpList = (params: QltTmpListParams) =>
  useQuery<BaseResponse<QltTmpListItem[]>, Error, QltTmpListItem[]>({
    queryKey: queryKeys.list(params),
    queryFn: () => getQltTmpList(params),
    select: (data) => data.data ?? [],
    enabled: Boolean(params.areaCd && params.fmDt && params.toDt),
  });

/** 고른 수입검사가 있을 때만 조회한다 */
export const useQltTmpBadList = (params: QltTmpBadListParams | null) =>
  useQuery<BaseResponse<QltTmpBadListItem[]>, Error, QltTmpBadListItem[]>({
    queryKey: queryKeys.badList(params ?? { inspNo: "", inspSeq: "", gbn: "" }),
    queryFn: () => getQltTmpBadList(params as QltTmpBadListParams),
    select: (data) => data.data ?? [],
    enabled: Boolean(params?.inspNo && params?.inspSeq),
  });

export type QltTmpSaveInput = {
  /** 수입검사 결과 — 고치지 않았으면 없다 */
  inspection: QltTmpUpdateRequest | null;
  /** 행삭제로 뺀 저장된 불량 유형 — 저장할 때 지운다 */
  badDeletes: QltTmpBadKey[];
  badInserts: QltTmpBadWriteRequest[];
  badUpdates: QltTmpBadWriteRequest[];
};

/**
 * 저장 — 지운 불량 유형, 수입검사 결과, 새 불량 유형, 고친 불량 유형을 차례로 보낸다.
 * 지우기를 먼저 한다: 같은 불량코드를 지우고 다시 넣는 경우에도 겹치지 않게.
 * 끝나면(일부 실패해도) 목록과 불량 유형을 다시 받는다
 */
export const useSaveQltTmp = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      inspection,
      badDeletes,
      badInserts,
      badUpdates,
    }: QltTmpSaveInput) => {
      for (const key of badDeletes) await deleteQltTmpBad(key);
      if (inspection) await updateQltTmp(inspection);
      for (const body of badInserts) await insertQltTmpBad(body);
      for (const body of badUpdates) await updateQltTmpBad(body);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.all }),
  });
};
