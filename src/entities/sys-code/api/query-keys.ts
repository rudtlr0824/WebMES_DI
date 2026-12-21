export const queryKeys = {
  all: ["sysCode"] as const,
  list: () => [...queryKeys.all, "list"] as const,
  detail: (clssTpCd: string) =>
    [...queryKeys.all, "detail", clssTpCd] as const,
  byClass: (clssTpCd: string) =>
    [...queryKeys.all, "byClass", clssTpCd] as const,
};
