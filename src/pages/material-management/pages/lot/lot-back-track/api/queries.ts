import { useQuery } from "@tanstack/react-query";
import {
  getBackTrackItems,
  getBackTrackLotList,
  getBackTrackUseList,
} from "./api.service";
import type {
  LotBackTrackItem,
  LotBackTrackLotListItem,
  LotBackTrackUseListItem,
} from "./types";

export const lotBackTrackKeys = {
  all: ["lot-back-track"] as const,
  items: () => [...lotBackTrackKeys.all, "items"] as const,
  lots: (itmCd: string) => [...lotBackTrackKeys.all, "lots", itmCd] as const,
  uses: (itmCd: string, lotNo: string) =>
    [...lotBackTrackKeys.all, "uses", itmCd, lotNo] as const,
};

/** 마스터 — 조회 조건이 없어 화면을 열면 바로 부른다 */
export const useBackTrackItemsQuery = () =>
  useQuery<LotBackTrackItem[]>({
    queryKey: lotBackTrackKeys.items(),
    queryFn: getBackTrackItems,
  });

/** 디테일 1 — 품목을 골라야 부른다 */
export const useBackTrackLotListQuery = (itmCd: string | null) =>
  useQuery<LotBackTrackLotListItem[]>({
    queryKey: lotBackTrackKeys.lots(itmCd ?? ""),
    queryFn: () => getBackTrackLotList({ itmCd: itmCd as string }),
    enabled: Boolean(itmCd),
  });

/** 디테일 2 — 품목과 LOT 을 모두 골라야 부른다 */
export const useBackTrackUseListQuery = (
  itmCd: string | null,
  lotNo: string | null,
) =>
  useQuery<LotBackTrackUseListItem[]>({
    queryKey: lotBackTrackKeys.uses(itmCd ?? "", lotNo ?? ""),
    queryFn: () =>
      getBackTrackUseList({ itmCd: itmCd as string, lotNo: lotNo as string }),
    enabled: Boolean(itmCd) && Boolean(lotNo),
  });
