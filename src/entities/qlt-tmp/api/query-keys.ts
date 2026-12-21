import type { QltTmpBadListParams, QltTmpListParams } from "../model/types";

export const queryKeys = {
  all: ["qlt-tmp"] as const,
  list: (params: QltTmpListParams) =>
    [...queryKeys.all, "list", params] as const,
  badList: (params: QltTmpBadListParams) =>
    [...queryKeys.all, "bad-list", params] as const,
};
