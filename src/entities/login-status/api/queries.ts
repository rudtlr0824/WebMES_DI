import { useQuery } from "@tanstack/react-query";
import { getLoginStatusList } from "./api.service";
import type { LoginStatusParams } from "../model/types";
import { queryKeys } from "./query-key";

export const useLoginStatusList = (params: LoginStatusParams) => {
  return useQuery({
    queryFn: () => getLoginStatusList(params),
    queryKey: queryKeys.list(params),
  });
};
