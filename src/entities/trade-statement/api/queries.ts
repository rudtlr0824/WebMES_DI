import { useQuery } from "@tanstack/react-query";
import { getTradeStatementList } from "./api.service";
import { queryKeys } from "./query-keys";
import type {
  TradeStatementItem,
  TradeStatementListParams,
  TradeStatementListResponse,
} from "../model/types";

/** 출고일자 기간이 다 정해져야 조회한다 */
export const useTradeStatementList = (params: TradeStatementListParams) =>
  useQuery<TradeStatementListResponse, Error, TradeStatementItem[]>({
    queryKey: queryKeys.list(params),
    queryFn: () => getTradeStatementList(params),
    select: (data) => data.items ?? [],
    enabled: Boolean(params.fmDt && params.toDt),
  });
