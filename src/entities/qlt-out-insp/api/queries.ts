import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { BaseResponse } from "@/shared/types/base-response";
import { getQltSlOutInspList, updateQltSlOutInsp } from "./api.service";
import { queryKeys } from "./query-keys";
import type {
  QltSlOutInspListItem,
  QltSlOutInspListParams,
} from "../model/types";

/** 출하검사(출하 상세) 목록 — 기간이 다 정해져야 조회한다 */
export const useQltSlOutInspList = (params: QltSlOutInspListParams) =>
  useQuery<BaseResponse<QltSlOutInspListItem[]>, Error, QltSlOutInspListItem[]>({
    queryKey: queryKeys.slList(params),
    queryFn: () => getQltSlOutInspList(params),
    select: (data) => data.data ?? [],
    enabled: Boolean(params.fmDt && params.toDt),
  });

/** 품질검사 저장 — 끝나면 출하검사 목록을 다시 받는다 */
export const useUpdateQltSlOutInsp = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateQltSlOutInsp,
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.all }),
  });
};
