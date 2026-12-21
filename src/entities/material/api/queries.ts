import { useQuery } from "@tanstack/react-query";
import { getMaterialItemsList } from "./api.service";
import { queryKeys } from "./query-keys";
import { type QueryOptions } from "@/shared/types/query-options";

type MaterialItemsResponse = Awaited<ReturnType<typeof getMaterialItemsList>>;

export const useMaterialItemsList = (
  itmCd: string,
  options?: QueryOptions<MaterialItemsResponse>,
) => {
  return useQuery({
    queryKey: queryKeys.list(itmCd),
    queryFn: () => getMaterialItemsList(itmCd),
    ...options,
  });
};
