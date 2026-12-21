import type { TradeStatementListParams } from "../model/types";

export const queryKeys = {
  all: ["trade-statement"] as const,
  list: (params: TradeStatementListParams) =>
    [...queryKeys.all, "list", params] as const,
};
