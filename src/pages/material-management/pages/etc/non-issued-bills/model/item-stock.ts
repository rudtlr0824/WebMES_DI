import { useMemo } from "react";
import { useItemStockQuery } from "../api";

/**
 * 품번 → 현재고. 출고 대상 품목 API(`/comm/item/out/detail`)에는 재고가 없어
 * [1617] 현재고현황과 같은 목록(`GET /inaud/stock/list`)에서 찾는다 (검수3
 * "자재청구 불출 현재고 컬럼 추가"). 창고를 나누지 않은 전체 합계다 — 출고창고는
 * 품목을 고른 뒤 팝업에서 정하기 때문이다. 청구서를 고르기 전에는 부르지 않는다.
 */
export const useItemStock = (enabled: boolean): Map<string, number> => {
  const stockQuery = useItemStockQuery(enabled);
  return useMemo(() => {
    const stock = new Map<string, number>();
    (stockQuery.data ?? []).forEach((item) => {
      const qty = Number(item.itmQty);
      if (item.itmCd && Number.isFinite(qty)) stock.set(item.itmCd, qty);
    });
    return stock;
  }, [stockQuery.data]);
};
