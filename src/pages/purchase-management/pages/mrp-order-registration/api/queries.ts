import { useQuery } from "@tanstack/react-query";
import { purOrdKeys } from "../../purchase-order-registration/api";
import {
  getPurMrpOrdMstList,
  getPurOrdCoMtrlList,
  getPurOrdMtrlList,
} from "./api.service";
import type {
  PurMrpOrdMstListItem,
  PurMrpOrdMstListParams,
  PurOrdCoMtrlItem,
  PurOrdMtrlItem,
} from "./types";

/**
 * 발주 쓰기(구매발주등록 mutation)가 `pur-ord` 아래를 모두 무효화하므로 그 밑에 둔다 —
 * 저장하면 발주 마스터 정보와 소요량 목록의 `구매발주량` 도 다시 받는다
 */
export const mrpOrdKeys = {
  all: [...purOrdKeys.all, "mrp"] as const,
  mstList: (params: PurMrpOrdMstListParams) =>
    [...mrpOrdKeys.all, "mst-list", params] as const,
  coMtrl: (slRlseNo: string) =>
    [...mrpOrdKeys.all, "co-mtrl", slRlseNo] as const,
  mtrl: (slRlseNo: string, coNo: string) =>
    [...mrpOrdKeys.all, "mtrl", slRlseNo, coNo] as const,
};

export const usePurMrpOrdMstListQuery = (params: PurMrpOrdMstListParams) => {
  const enabled =
    Boolean(params.fm_dt?.trim()) && Boolean(params.to_dt?.trim());
  return useQuery<PurMrpOrdMstListItem[]>({
    queryKey: mrpOrdKeys.mstList(params),
    queryFn: () => getPurMrpOrdMstList(params),
    enabled,
  });
};

/** 매입처 목록 — 수주번호를 골라 조회해야 받는다 */
export const usePurOrdCoMtrlListQuery = (slRlseNo: string | null) => {
  return useQuery<PurOrdCoMtrlItem[]>({
    queryKey: mrpOrdKeys.coMtrl(slRlseNo ?? ""),
    queryFn: () => getPurOrdCoMtrlList(slRlseNo as string),
    enabled: Boolean(slRlseNo),
  });
};

/** 소요량 목록 — 매입처 행을 골라야 받는다 */
export const usePurOrdMtrlListQuery = (
  slRlseNo: string | null,
  coNo: string | null,
) => {
  return useQuery<PurOrdMtrlItem[]>({
    queryKey: mrpOrdKeys.mtrl(slRlseNo ?? "", coNo ?? ""),
    queryFn: () => getPurOrdMtrlList(slRlseNo as string, coNo as string),
    enabled: Boolean(slRlseNo) && Boolean(coNo),
  });
};
