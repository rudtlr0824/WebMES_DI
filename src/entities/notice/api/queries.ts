import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getNoticeList,
  getNoticeDetail,
  postNotice,
  putNotice,
  deleteNotice,
  postNoticeFile,
  deleteNoticeFile,
} from "./api.service";
import { queryKeys } from "./query-keys";
import type { Notice, NoticeCode, NoticeDetail, NoticeParams } from "../model/types";
import type { BaseResponse } from "@/shared/types/base-response";
import type { BoardFileChange } from "@/shared";

export const useNoticeList = (params?: NoticeParams) => {
  return useQuery<BaseResponse<Notice[]>, Error, Notice[]>({
    queryKey: queryKeys.list(params),
    queryFn: () => getNoticeList(params),
    select: (data) => data.data ?? [],
  });
};

export const useNoticeDetail = (ntcNo: number | undefined, ntcCd: NoticeCode) => {
  return useQuery<BaseResponse<NoticeDetail>, Error, NoticeDetail | null>({
    queryKey: queryKeys.detail(ntcNo ?? 0),
    queryFn: () => getNoticeDetail(ntcNo!, ntcCd),
    enabled: ntcNo != null && ntcNo > 0,
    select: (data) => data.data ?? null,
  });
};

/** POST /sys/notice — 등록 후 목록을 다시 불러온다 */
export const useCreateNotice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: postNotice,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.all });
    },
  });
};

/**
 * PUT /sys/notice/{ntc_no} — 수정 후 목록과 상세를 함께 다시 불러온다.
 * 제목은 목록에서, 내용은 상세에서 오므로 한쪽만 무효화하면 예전 값이 남는다.
 *
 * 첨부파일을 바꿨으면 제목·내용 다음에 `…/file` 로 올리거나 지운다.
 * 파일만 실패해도 제목·내용은 이미 저장됐으므로 성공·실패와 상관없이 다시 불러온다.
 */
export const useUpdateNotice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      ntcNo,
      file,
      ...payload
    }: {
      ntcNo: number;
      ntcCd: NoticeCode;
      titDesc: string;
      subjDesc: string;
      file?: BoardFileChange | null;
    }) => {
      await putNotice(ntcNo, payload);
      if (file?.kind === "replace") await postNoticeFile(ntcNo, payload.ntcCd, file.file);
      if (file?.kind === "remove") await deleteNoticeFile(ntcNo, payload.ntcCd);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.all });
    },
  });
};

/** DELETE /sys/notice/{ntc_no} — 삭제 후 목록을 다시 불러온다 */
export const useDeleteNotice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ ntcNo, ntcCd }: { ntcNo: number; ntcCd: NoticeCode }) =>
      deleteNotice(ntcNo, ntcCd),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.all });
    },
  });
};
