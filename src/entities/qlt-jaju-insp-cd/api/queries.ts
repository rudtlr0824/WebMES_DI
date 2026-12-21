import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { BaseResponse } from "@/shared/types/base-response";
import type {
  JajuImgParams,
  JajuImgResponse,
  JajuImgUploadBody,
  JajuInspCd,
  JajuInspCdParams,
  JajuInspDelBody,
  JajuInspInsRow,
  JajuInspUpdRow,
  JajuMutationResponse,
} from "../model/types";
import {
  deleteJajuImg,
  deleteJajuInspDel,
  getJajuImg,
  getJajuInspCdList,
  postJajuImg,
  postJajuInspIns,
  putJajuInspUpd,
} from "./api.service";
import { queryKeys } from "./query-keys";

export const useJajuInspCdList = (params: JajuInspCdParams, enabled = true) =>
  useQuery<BaseResponse<JajuInspCd[]>, Error, JajuInspCd[]>({
    queryKey: queryKeys.list(params),
    queryFn: () => getJajuInspCdList(params),
    select: (data) => data.data ?? [],
    enabled: enabled && Boolean(params.itmCd),
  });

export const useJajuImg = (params: JajuImgParams, enabled = true) =>
  useQuery<BaseResponse<JajuImgResponse[]>, Error, JajuImgResponse | null>({
    queryKey: queryKeys.img(params),
    queryFn: () => getJajuImg(params),
    // The endpoint returns `data` as an array; take the first record.
    select: (data) => data.data?.[0] ?? null,
    enabled: enabled && Boolean(params.itmCd),
  });

export const useInsertJajuInspMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<BaseResponse<JajuMutationResponse>, Error, JajuInspInsRow>({
    mutationFn: postJajuInspIns,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.all });
    },
  });
};

export const useUpdateJajuInspMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<BaseResponse<JajuMutationResponse>, Error, JajuInspUpdRow>({
    mutationFn: putJajuInspUpd,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.all });
    },
  });
};

export const useDeleteJajuInspMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<BaseResponse<JajuMutationResponse>, Error, JajuInspDelBody>({
    mutationFn: deleteJajuInspDel,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.all });
    },
  });
};

export const useUploadJajuImgMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<BaseResponse<JajuMutationResponse>, Error, JajuImgUploadBody>({
    mutationFn: postJajuImg,
    onSuccess: (response) => {
      // rtnCd/rtnMsg live at the top level of BaseResponse, not under `data`.
      if (response.rtnCd === "NG") {
        toast.error(response.rtnMsg || "등록에 실패했습니다");
        return;
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.all });
    },
  });
};

export const useDeleteJajuImgMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<BaseResponse<JajuMutationResponse>, Error, JajuImgParams>({
    mutationFn: deleteJajuImg,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.all });
    },
  });
};
