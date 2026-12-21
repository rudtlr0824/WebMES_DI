import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { BaseResponse } from "@/shared/types/base-response";
import { getQltEtcInspList, updateQltEtcInsp } from "./api.service";
import { queryKeys } from "./query-keys";
import type { QltEtcInspListItem, QltEtcInspListParams } from "../model/types";

/** 기간이 다 정해져야 조회한다 */
export const useQltEtcInspList = (params: QltEtcInspListParams) =>
  useQuery<BaseResponse<QltEtcInspListItem[]>, Error, QltEtcInspListItem[]>({
    queryKey: queryKeys.list(params),
    queryFn: () => getQltEtcInspList(params),
    select: (data) => data.data ?? [],
    enabled: Boolean(params.fmDt && params.toDt),
  });

/** 품질검사 저장 — 끝나면 목록을 다시 받는다 */
export const useUpdateQltEtcInsp = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateQltEtcInsp,
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.all }),
  });
};
