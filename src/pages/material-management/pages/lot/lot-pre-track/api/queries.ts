import { useQuery } from "@tanstack/react-query";
import {
  getPreTrackLotList,
  getPreTrackOrders,
  getPreTrackProductList,
} from "./api.service";
import type {
  LotPreTrackItem,
  LotPreTrackLotListItem,
  LotPreTrackProductListItem,
} from "./types";

export const lotPreTrackKeys = {
  all: ["lot-pre-track"] as const,
  orders: (prodPlnDt: string) =>
    [...lotPreTrackKeys.all, "orders", prodPlnDt] as const,
  products: (slRlseNo: string) =>
    [...lotPreTrackKeys.all, "products", slRlseNo] as const,
  lots: (ordNo: string, ordSeq: number | null) =>
    [...lotPreTrackKeys.all, "lots", ordNo, ordSeq ?? ""] as const,
};

/** 마스터 — 지시일자로 부른다 */
export const usePreTrackOrdersQuery = (prodPlnDt: string) =>
  useQuery<LotPreTrackItem[]>({
    queryKey: lotPreTrackKeys.orders(prodPlnDt),
    queryFn: () => getPreTrackOrders({ prodPlnDt }),
    enabled: Boolean(prodPlnDt),
  });

/** 디테일 1 — 수주를 골라야 부른다 */
export const usePreTrackProductListQuery = (slRlseNo: string | null) =>
  useQuery<LotPreTrackProductListItem[]>({
    queryKey: lotPreTrackKeys.products(slRlseNo ?? ""),
    queryFn: () => getPreTrackProductList({ slRlseNo: slRlseNo as string }),
    enabled: Boolean(slRlseNo),
  });

/** 디테일 2 — 작업지시를 골라야 부른다 (수주번호가 아니라 `ordNo`·`ordSeq` 다) */
export const usePreTrackLotListQuery = (
  ordNo: string | null,
  ordSeq: number | null,
) =>
  useQuery<LotPreTrackLotListItem[]>({
    queryKey: lotPreTrackKeys.lots(ordNo ?? "", ordSeq),
    queryFn: () =>
      getPreTrackLotList({ ordNo: ordNo as string, ordSeq: ordSeq as number }),
    enabled: Boolean(ordNo) && ordSeq !== null,
  });
