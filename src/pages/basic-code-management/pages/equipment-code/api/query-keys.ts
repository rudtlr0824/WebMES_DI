export const equipmentCodeQueryKeys = {
  all: ["equipment-code"] as const,
  list: () => [...equipmentCodeQueryKeys.all, "list"] as const,
};
