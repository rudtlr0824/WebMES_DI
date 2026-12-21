import type { RequestParams } from "../model/types";

export const queryKeys = {
  all: ["requests"] as const,
  list: (params?: RequestParams) =>
    [...queryKeys.all, "list", params ?? {}] as const,
  detail: (ntcNo: number) => [...queryKeys.all, "detail", ntcNo] as const,
};
