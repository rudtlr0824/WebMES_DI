import type { InaudMastListParams } from "./types";

export const inaudKeys = {
  all: ["inaud"] as const,

  mastList: (params: InaudMastListParams) =>
    [...inaudKeys.all, "mast-list", params] as const,

  dtlList: (insrlNo: string) =>
    [...inaudKeys.all, "dtl-list", insrlNo] as const,

  /** 가입고 내역 — 가입고 등록·삭제 뒤에는 이 접두어로 모두 무효화한다 */
  tmpHistoryAll: () => [...inaudKeys.all, "tmp-history"] as const,
  tmpHistory: (fmDt: string, toDt: string) =>
    [...inaudKeys.tmpHistoryAll(), fmDt, toDt] as const,
};
