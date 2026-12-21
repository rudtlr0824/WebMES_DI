import type { ProdOrderDtlListParams, ProdOrderMstListParams } from "./types";

export const customProductionQueryKeys = {
  all: ["custom-production"] as const,
  prodOrderMstList: (params: ProdOrderMstListParams) =>
    [...customProductionQueryKeys.all, "prod-order-mst-list", params] as const,
  prodOrderDtlList: (params: ProdOrderDtlListParams) =>
    [...customProductionQueryKeys.all, "prod-order-dtl-list", params] as const,
};
