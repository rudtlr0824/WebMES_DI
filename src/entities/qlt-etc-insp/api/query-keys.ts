import type { QltEtcInspListParams } from "../model/types";

export const queryKeys = {
  all: ["qlt-etc-insp"] as const,
  list: (params: QltEtcInspListParams) =>
    [...queryKeys.all, "list", params] as const,
};
