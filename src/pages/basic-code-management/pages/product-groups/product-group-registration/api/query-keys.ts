export const itemRepKeys = {
  all: ["item-rep"] as const,
  list: () => [...itemRepKeys.all, "list"] as const,
};
