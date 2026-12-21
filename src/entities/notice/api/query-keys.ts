import type { NoticeParams } from "../model/types";

export const queryKeys = {
  all: ["notices"] as const,
  list: (params?: NoticeParams) =>
    [...queryKeys.all, "list", params ?? {}] as const,
  detail: (ntcNo: number) => [...queryKeys.all, "detail", ntcNo] as const,
};
