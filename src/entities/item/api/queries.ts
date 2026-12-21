import { useQuery } from "@tanstack/react-query";
import { getItemDetail, getItemList, getItemRoutList } from "./api.service";
import { queryKeys } from "./query-keys";
import type { Item, ItemDetail, ItemRoutRes } from "./types";
import type { QueryOptions } from "@/shared/types/query-options";

export const useItemsList = (clssCd: string) => {
  return useQuery<Item[]>({
    queryFn: () => getItemList(clssCd),
    // 분류마다 목록이 다르다 — 키에 넣지 않으면 G 목록이 W 조회에도 캐시로 돌아온다
    queryKey: queryKeys.list(clssCd),
  });
};

export const useItemRoutList = (
  clssCd: string,
  options?: QueryOptions<ItemRoutRes>,
) => {
  return useQuery<ItemRoutRes>({
    queryFn: () => getItemRoutList(clssCd),
    queryKey: queryKeys.itemRout(clssCd),
    ...options,
  });
};

/** 품목 한 건 — 코드가 비어 있으면 부르지 않는다 */
export const useItemDetail = (itmCd: string) => {
  return useQuery<ItemDetail>({
    queryFn: () => getItemDetail(itmCd),
    queryKey: queryKeys.detail(itmCd),
    enabled: Boolean(itmCd),
    staleTime: 5 * 60 * 1000,
  });
};
