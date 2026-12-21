import type { JajuImgParams, JajuInspCdParams } from "../model/types";

export const queryKeys = {
  all: ["qlt-jaju-insp-cd"] as const,
  list: (params: JajuInspCdParams) =>
    [...queryKeys.all, "list", params] as const,
  img: (params: JajuImgParams) =>
    [...queryKeys.all, "img", params] as const,
};
