export const queryKeys = {
  all: ["rout"] as const,
  list: () => [...queryKeys.all, "list"] as const,
};
