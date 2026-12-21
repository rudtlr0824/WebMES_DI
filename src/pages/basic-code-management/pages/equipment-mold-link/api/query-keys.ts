export const eqMoldLinkQueryKeys = {
  all: ["cd", "eq-mold"] as const,
  list: (eqNo: string) => [...eqMoldLinkQueryKeys.all, "list", eqNo] as const,
};
