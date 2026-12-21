export const queryKeys = {
  all: ["combo"] as const,
  list: () => [...queryKeys.all, "list"] as const,
};
