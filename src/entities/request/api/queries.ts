import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getRequestList,
  getRequestDetail,
  postRequest,
  putRequest,
  putRequestAnswer,
  postRequestFile,
  deleteRequestFile,
} from "./api.service";
import { queryKeys } from "./query-keys";
import type { Request, RequestDetail, RequestParams } from "../model/types";
import type { BaseResponse } from "@/shared/types/base-response";
import type { BoardFileChange } from "@/shared";

export const useRequestList = (params?: RequestParams) => {
  return useQuery<BaseResponse<Request[]>, Error, Request[]>({
    queryKey: queryKeys.list(params),
    queryFn: () => getRequestList(params),
    select: (data) => data.data ?? [],
  });
};

export const useRequestDetail = (ntcNo: number | undefined) => {
  return useQuery<BaseResponse<RequestDetail>, Error, RequestDetail | null>({
    queryKey: queryKeys.detail(ntcNo ?? 0),
    queryFn: () => getRequestDetail(ntcNo!),
    enabled: ntcNo != null && ntcNo > 0,
    select: (data) => data.data ?? null,
  });
};

/** POST /sys/request — 등록 후 목록을 다시 불러온다 */
export const useCreateRequest = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: postRequest,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.all });
    },
  });
};

/**
 * PUT /sys/request/{ntc_no} — 수정 후 목록과 상세를 함께 다시 불러온다.
 * 제목은 목록에서, 내용은 상세에서 오므로 둘 다 무효화하지 않으면
 * 저장한 뒤에도 예전 값이 남는다.
 *
 * 첨부파일을 바꿨으면 제목·내용 다음에 `…/file` 로 올리거나 지운다.
 * 파일만 실패해도 제목·내용은 이미 저장됐으므로 성공·실패와 상관없이 다시 불러온다.
 */
export const useUpdateRequest = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      ntcNo,
      file,
      ...payload
    }: {
      ntcNo: number;
      titDesc: string;
      subjDesc: string;
      ntcStsCd?: string | null;
      file?: BoardFileChange | null;
    }) => {
      await putRequest(ntcNo, payload);
      if (file?.kind === "replace") await postRequestFile(ntcNo, file.file);
      if (file?.kind === "remove") await deleteRequestFile(ntcNo);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.all });
    },
  });
};

/** PUT /sys/request/{ntc_no}/answer — 저장 후 상세를 다시 불러와 저장된 답변을 보여 준다 */
export const useUpdateRequestAnswer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ ntcNo, ntcAnsDesc }: { ntcNo: number; ntcAnsDesc: string }) =>
      putRequestAnswer(ntcNo, ntcAnsDesc),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.all });
    },
  });
};
