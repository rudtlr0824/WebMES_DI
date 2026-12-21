import type { LoginStatusParams } from "../model/types";

export const queryKeys = {
  all: ["login-status"],
  list: (params?: LoginStatusParams) =>
    [...queryKeys.all, "list", params ?? {}] as const,
};
