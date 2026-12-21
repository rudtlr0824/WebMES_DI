import { useMemo } from "react";
import { useItemsList } from "@/entities/item";
import type { ItemNames } from "./map";

/**
 * 품목마스터(`/cd/item`)에서 분류명·단위명을 찾는다 — 출고 대상 품목 API 에는
 * 분류가 없고 단위는 코드로만 온다. 의뢰등록과 같은 목록이라 캐시를 같이 쓴다.
 */
export const useItemNames = (): ItemNames => {
  const itemsQuery = useItemsList("");
  return useMemo(() => {
    const categories = new Map<string, string>();
    const units = new Map<string, string>();
    (itemsQuery.data ?? []).forEach((item) => {
      if (item.itmCd && item.itmGrpClssNm) {
        categories.set(item.itmCd, item.itmGrpClssNm);
      }
      if (item.uomCd && item.uomNm) units.set(item.uomCd, item.uomNm);
    });
    return { categories, units };
  }, [itemsQuery.data]);
};
