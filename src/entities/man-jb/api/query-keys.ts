import type {
  ManJbMaterialHistoryParams,
  ManJbMaterialListParams,
  ManJbPerformanceHistoryParams,
  ManJbRouteListParams,
  ManProdStatusListParams,
} from "../model/types";

export const queryKeys = {
  all: ["man-jb"] as const,
  routeList: (params: ManJbRouteListParams) =>
    [...queryKeys.all, "route-list", params] as const,
  performanceHistory: (params: ManJbPerformanceHistoryParams) =>
    [...queryKeys.all, "performance-history", params] as const,
  materialList: (params: ManJbMaterialListParams) =>
    [...queryKeys.all, "material-list", params] as const,
  materialHistory: (params: ManJbMaterialHistoryParams) =>
    [...queryKeys.all, "material-history", params] as const,
  badList: (params: ManProdStatusListParams) =>
    [...queryKeys.all, "bad-list", params] as const,
  idleList: (params: ManProdStatusListParams) =>
    [...queryKeys.all, "idle-list", params] as const,
  moldList: (params: ManProdStatusListParams) =>
    [...queryKeys.all, "mold-list", params] as const,
};
