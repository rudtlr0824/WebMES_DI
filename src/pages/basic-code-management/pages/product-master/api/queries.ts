import { useQuery } from "@tanstack/react-query";
import { getCdItmRoutList, getCdMtrlItmList, getCdRoutList } from "./api.service";
import { productMasterCdQueryKeys } from "./query-keys";

export { useProductMasterItemListQuery } from "../../product-groups/product-master-management/api/queries";

const cdListOptions = {
  staleTime: 30_000,
  retry: 1,
} as const;

/** `GET /cd/mtrl/itm/list?itm_cd=` — `docs/product-master-cd-api.md` */
export function useCdMtrlItmListQuery(itmCd: string | null) {
  const trimmed = itmCd?.trim() ?? "";
  return useQuery({
    queryKey: productMasterCdQueryKeys.mtrlItmList(trimmed || "_"),
    queryFn: () => getCdMtrlItmList(trimmed),
    enabled: Boolean(trimmed),
    ...cdListOptions,
  });
}

/** `GET /cd/rout?itm_cd=` — 공정유형(공정코드/공정명/작업장) */
export function useCdRoutListQuery(itmCd: string | null) {
  const trimmed = itmCd?.trim() ?? "";
  return useQuery({
    queryKey: productMasterCdQueryKeys.routList(trimmed || "_"),
    queryFn: () => getCdRoutList(trimmed),
    enabled: Boolean(trimmed),
    ...cdListOptions,
  });
}

/** `GET /cd/itm/rout/list?itm_cd=` — 공정유형 + 맵핑 */
export function useCdItmRoutListQuery(itmCd: string | null) {
  const trimmed = itmCd?.trim() ?? "";
  return useQuery({
    queryKey: productMasterCdQueryKeys.itmRoutList(trimmed || "_"),
    queryFn: () => getCdItmRoutList(trimmed),
    enabled: Boolean(trimmed),
    ...cdListOptions,
  });
}
