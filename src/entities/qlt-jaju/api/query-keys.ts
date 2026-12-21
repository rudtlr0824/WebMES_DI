import type {
  QltJajuChartParams,
  QltJajuDtlParams,
  QltJajuWorkParams,
  RequestParams,
} from "../model/types";

export const queryKeys = {
  all: ["qlt-jaju"] as const,
  list: (params?: RequestParams) =>
    [...queryKeys.all, "list", params ?? {}] as const,
  dtlList: (params: QltJajuDtlParams) =>
    [...queryKeys.all, "dtl-list", params] as const,
  cardChart: (params: QltJajuChartParams) =>
    [...queryKeys.all, "card-chart", params] as const,
  barChart: (params: QltJajuChartParams) =>
    [...queryKeys.all, "bar-chart", params] as const,
  workList: (params: QltJajuWorkParams) =>
    [...queryKeys.all, "work-list", params] as const,
};
