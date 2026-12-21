import { useQuery } from "@tanstack/react-query";
import {
  getLotStockDetail,
  getLotStockList,
  getLotStockMast,
} from "./api.service";
import type {
  LotStockDetailItem,
  LotStockListItem,
  LotStockMastItem,
} from "./types";

export const lotStockKeys = {
  all: ["lot-stock"] as const,
  items: () => [...lotStockKeys.all, "items"] as const,
  lots: (itmCd: string) => [...lotStockKeys.all, "lots", itmCd] as const,
  inaud: (itmCd: string, lotNo: string) =>
    [...lotStockKeys.all, "inaud", itmCd, lotNo] as const,
};

/** 마스터 — 조회 조건이 없어 화면을 열면 바로 부른다 */
export const useLotStockMastQuery = () =>
  useQuery<LotStockMastItem[]>({
    queryKey: lotStockKeys.items(),
    queryFn: getLotStockMast,
  });

/** 디테일 1 — 품목을 골라야 부른다 */
export const useLotStockListQuery = (itmCd: string | null) =>
  useQuery<LotStockListItem[]>({
    queryKey: lotStockKeys.lots(itmCd ?? ""),
    queryFn: () => getLotStockList({ itmCd: itmCd as string }),
    enabled: Boolean(itmCd),
  });

/** 디테일 2 — 품목과 LOT 을 모두 골라야 부른다 */
export const useLotStockDetailQuery = (
  itmCd: string | null,
  lotNo: string | null,
) =>
  useQuery<LotStockDetailItem[]>({
    queryKey: lotStockKeys.inaud(itmCd ?? "", lotNo ?? ""),
    queryFn: () =>
      getLotStockDetail({ itmCd: itmCd as string, lotNo: lotNo as string }),
    enabled: Boolean(itmCd) && Boolean(lotNo),
  });
