import { useQuery } from "@tanstack/react-query";
import { getComboList } from "./api.service";
import { queryKeys } from "./query-keys";
import type { Combo } from "./types";
import type { BaseResponse, QueryOptions } from "@/shared/types";

export const useComboList = (options?: QueryOptions<BaseResponse<Combo[]>>) => {
  return useQuery<BaseResponse<Combo[]>, Error, Combo[]>({
    queryFn: getComboList,
    queryKey: queryKeys.list(),
    select: (data) => data.data,
    ...options,
  });
};
