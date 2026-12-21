import { useQuery } from "@tanstack/react-query";
import { getCoCallList, getPurCoStatusList } from "./api.service";
import type {
  CoCallItem,
  PurCoStatusListItem,
  PurCoStatusListParams,
} from "./types";

export const purCoStatusKeys = {
  all: ["pur-co-status"] as const,
  list: (params: PurCoStatusListParams) =>
    [...purCoStatusKeys.all, "list", params] as const,
  coCall: () => [...purCoStatusKeys.all, "co-call"] as const,
};

/** 필터의 `거래처` 옵션 */
export const useCoCallListQuery = () =>
  useQuery<CoCallItem[]>({
    queryKey: purCoStatusKeys.coCall(),
    queryFn: getCoCallList,
  });

export const usePurCoStatusListQuery = (params: PurCoStatusListParams) => {
  const enabled =
    Boolean(params.fm_dt?.trim()) && Boolean(params.to_dt?.trim());
  return useQuery<PurCoStatusListItem[]>({
    queryKey: purCoStatusKeys.list(params),
    queryFn: () => getPurCoStatusList(params),
    enabled,
  });
};
