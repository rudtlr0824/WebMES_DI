import type { SlMstListParams } from "./types";

export const orderRegistrationKeys = {
  all: ["order-registration"] as const,

  masterList: (params: SlMstListParams) =>
    [...orderRegistrationKeys.all, "mst-list", params] as const,

  detailList: (slRlseNo: string) =>
    [...orderRegistrationKeys.all, "dtl-list", slRlseNo] as const,
};
