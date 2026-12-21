export const coKeys = {
  all: ["cd-co"] as const,
  list: (coNo?: string) => [...coKeys.all, "list", coNo ?? ""] as const,
};
