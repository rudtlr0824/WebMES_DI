export const itemGroupKeys = {
  all: ["product-group-management"] as const,
  majorList: (clss: string) => [...itemGroupKeys.all, "major", clss] as const,
  middleList: (n1st: string, clss: string) =>
    [...itemGroupKeys.all, "middle", n1st, clss] as const,
};
