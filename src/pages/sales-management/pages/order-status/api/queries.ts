import { useQuery } from "@tanstack/react-query";
import { getSlResultList } from "./api.service";
import type { SlResultListItem, SlResultListParams } from "./types";

export const slResultKeys = {
  all: ["sl-result"] as const,
  list: (params: SlResultListParams) =>
    [...slResultKeys.all, "list", params] as const,
};

export const useSlResultListQuery = (params: SlResultListParams) => {
  const enabled =
    Boolean(params.fm_dt?.trim()) && Boolean(params.to_dt?.trim());
  return useQuery<SlResultListItem[]>({
    queryKey: slResultKeys.list(params),
    queryFn: () => getSlResultList(params),
    enabled,
  });
};
