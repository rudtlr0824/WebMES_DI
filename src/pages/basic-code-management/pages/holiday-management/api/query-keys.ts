export const dayOffKeys = {
  all: ["day-off"] as const,
  list: () => [...dayOffKeys.all, "list"] as const,
};
