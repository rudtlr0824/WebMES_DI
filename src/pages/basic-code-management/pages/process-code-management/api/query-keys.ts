export const processCodeQueryKeys = {
  all: ["process-code-management"] as const,
  routList: () => [...processCodeQueryKeys.all, "rout-list"] as const,
};
