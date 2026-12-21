export const queryKeys = {
  all: ["material-items"] as const,
  list: (params?: string) => [...queryKeys.all, "list", params ?? ""] as const,
};
