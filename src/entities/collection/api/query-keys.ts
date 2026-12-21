import type {
  CltBilListParams,
  CltBilMstListParams,
  CltStatusParams,
} from "./types";

export const collectionQueryKeys = {
  all: ["collection-bill"] as const,
  mstList: (params: CltBilMstListParams) =>
    [...collectionQueryKeys.all, "mst-list", params] as const,
  list: (params: CltBilListParams) =>
    [...collectionQueryKeys.all, "list", params] as const,
  detail: (cltBilNo: string, areaCd: string) =>
    [...collectionQueryKeys.all, "detail", cltBilNo, areaCd] as const,
  statusSummary: (params: CltStatusParams) =>
    [...collectionQueryKeys.all, "status-summary", params] as const,
  statusCoMonth: (params: CltStatusParams) =>
    [...collectionQueryKeys.all, "status-co-month", params] as const,
  statusOrders: (params: CltStatusParams) =>
    [...collectionQueryKeys.all, "status-orders", params] as const,
  statusHistory: (slRlseNo: string, ym: string) =>
    [...collectionQueryKeys.all, "status-history", slRlseNo, ym] as const,
};
