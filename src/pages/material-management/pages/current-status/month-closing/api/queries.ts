import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getMonthClosingList, postMonthClosing } from "./api.service";
import type {
  MonthClosingListItem,
  MonthClosingRequest,
  MonthClosingResponse,
} from "./types";

export const monthClosingKeys = {
  all: ["month-closing"] as const,
  list: (fmDt: string) => [...monthClosingKeys.all, "list", fmDt] as const,
};

export const useMonthClosingListQuery = (fmDt: string) =>
  useQuery<MonthClosingListItem[]>({
    queryKey: monthClosingKeys.list(fmDt),
    queryFn: () => getMonthClosingList({ fmDt }),
    enabled: fmDt.length === 6,
  });

/** 마감처리 — 끝나면 그 달의 목록을 다시 부른다 */
export const useMonthClosingMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<MonthClosingResponse, unknown, MonthClosingRequest>({
    mutationFn: postMonthClosing,
    onSettled: (_data, _error, variables) => {
      queryClient.invalidateQueries({
        queryKey: monthClosingKeys.list(variables.fmDt),
      });
    },
  });
};
