export const bomQueryKeys = {
  all: ["bom"] as const,
  list: (assyCd: string) => [...bomQueryKeys.all, "list", assyCd] as const,
  dtl: (assyCd: string) => [...bomQueryKeys.all, "dtl", assyCd] as const,
};
