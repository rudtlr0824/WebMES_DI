import { useQuery } from "@tanstack/react-query";
import { getPurOrdResultList } from "./api.service";
import type { PurOrdResultListItem, PurOrdResultListParams } from "./types";

export const purOrdResultKeys = {
  all: ["pur-ord-result"] as const,
  list: (params: PurOrdResultListParams) =>
    [...purOrdResultKeys.all, "list", params] as const,
};

export const usePurOrdResultListQuery = (params: PurOrdResultListParams) => {
  const enabled =
    Boolean(params.fm_dt?.trim()) && Boolean(params.to_dt?.trim());
  return useQuery<PurOrdResultListItem[]>({
    queryKey: purOrdResultKeys.list(params),
    queryFn: () => getPurOrdResultList(params),
    enabled,
  });
};
