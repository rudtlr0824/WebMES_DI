import { useQuery } from "@tanstack/react-query";
import { getRoutList } from "./api.service";
import { queryKeys } from "./query-keys";
import type { Rout } from "./types";
import { type QueryOptions } from "@/shared/types/query-options";

export const useRoutList = (options?: QueryOptions<Rout[]>) => {
  return useQuery<Rout[]>({
    queryFn: getRoutList,
    queryKey: queryKeys.list(),
    ...options,
  });
};
