export const queryKeys = {
  all: ["items"] as const,
  list: (params?: string) => [...queryKeys.all, "list", params ?? ""] as const,
  itemRout: (params: string) => [...queryKeys.all, "item-routs", params ?? ""],
  detail: (itmCd: string) => [...queryKeys.all, "detail", itmCd] as const,
};
