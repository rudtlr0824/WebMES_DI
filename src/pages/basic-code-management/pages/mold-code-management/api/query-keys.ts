export const moldCodeQueryKeys = {
  all: ["mold-code-management"] as const,
  moldList: () => [...moldCodeQueryKeys.all, "mold-list"] as const,
  coCallList: () => [...moldCodeQueryKeys.all, "co-call"] as const,
};
