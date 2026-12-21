import type { QltSlOutInspListParams } from "../model/types";

export const queryKeys = {
  all: ["qlt-out-insp"] as const,
  slList: (params: QltSlOutInspListParams) =>
    [...queryKeys.all, "sl-list", params] as const,
};
