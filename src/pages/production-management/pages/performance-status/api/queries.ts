import { useQuery } from "@tanstack/react-query";
import { getJbHistory } from "./api.service";
import type { JbHistoryItem, JbHistoryParams } from "./types";

export const jbHistoryKeys = {
  all: ["jb-history"] as const,
  list: (params: JbHistoryParams) =>
    [...jbHistoryKeys.all, "list", params] as const,
};

export const useJbHistoryQuery = (params: JbHistoryParams) => {
  const enabled = Boolean(params.fmDt?.trim()) && Boolean(params.toDt?.trim());
  return useQuery<JbHistoryItem[]>({
    queryKey: jbHistoryKeys.list(params),
    queryFn: () => getJbHistory(params),
    enabled,
  });
};
