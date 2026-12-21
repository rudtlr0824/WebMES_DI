import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getStockDtlList, getStockList, getStockLocList } from "./api.service";
import type {
  InaudStkDtlListItem,
  InaudStkListItem,
  InaudStkListParams,
  InaudStkLocListItem,
} from "./types";

export const currentStockKeys = {
  all: ["current-stock-status"] as const,
  items: (p: InaudStkListParams) =>
    [...currentStockKeys.all, "items", p.locCd ?? "", p.itmGrpClssCd ?? "", p.chk ?? ""] as const,
  inaud: (itmCd: string, locCd: string, fmDt: string) =>
    [...currentStockKeys.all, "inaud", itmCd, locCd, fmDt] as const,
  loc: (itmCd: string) => [...currentStockKeys.all, "loc", itmCd] as const,
};

/**
 * 오른쪽 두 목록은 다른 품목을 골라도 새 응답이 올 때까지 앞 품목의 행을 둔다 —
 * 비우면 표가 0.5초쯤 0건이 됐다가 다시 차서 깜빡였다. 품목이 없으면 그대로 비운다
 */
const keepRowsWhileLoading = (itmCd: string | null) =>
  itmCd ? keepPreviousData : undefined;

/** 왼쪽 목록 — 조건이 모두 선택이라 언제든 부를 수 있다 */
export const useStockListQuery = (params: InaudStkListParams) =>
  useQuery<InaudStkListItem[]>({
    queryKey: currentStockKeys.items(params),
    queryFn: () => getStockList(params),
  });

/** 오른쪽 위 — `itmCd`·`fmDt` 는 필수, 창고가 `전체` 면 `locCd` 없이 모든 창고를 받는다 */
export const useStockDtlListQuery = (
  itmCd: string | null,
  locCd: string,
  fmDt: string,
) =>
  useQuery<InaudStkDtlListItem[]>({
    queryKey: currentStockKeys.inaud(itmCd ?? "", locCd, fmDt),
    queryFn: () =>
      getStockDtlList({ itmCd: itmCd as string, locCd, fmDt }),
    enabled: Boolean(itmCd) && Boolean(fmDt),
    placeholderData: keepRowsWhileLoading(itmCd),
  });

/** 오른쪽 아래 — 품목만 있으면 된다 */
export const useStockLocListQuery = (itmCd: string | null) =>
  useQuery<InaudStkLocListItem[]>({
    queryKey: currentStockKeys.loc(itmCd ?? ""),
    queryFn: () => getStockLocList({ itmCd: itmCd as string }),
    enabled: Boolean(itmCd),
    placeholderData: keepRowsWhileLoading(itmCd),
  });
