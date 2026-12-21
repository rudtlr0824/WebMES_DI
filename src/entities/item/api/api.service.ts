import { apiClient } from "@/shared/lib";
import type { Item, ItemDetail } from "./types";
import { type ItemRoutRes } from "./types";

export const getItemList = async (clssCd: string): Promise<Item[]> => {
  // 백엔드가 path param → query param 으로 변경됨 (GET /cd/item?itmGrpClssCd=)
  const clss = clssCd?.trim() ?? "";
  const response = await apiClient.get("/cd/item", {
    params: clss ? { itmGrpClssCd: clss } : undefined,
  });
  return response.data;
};

export const getItemRoutList = async (clssCd: string): Promise<ItemRoutRes> => {
  const response = await apiClient.get(`/cd/itm/rout/list`, {
    params: { itm_cd: clssCd },
  });
  return response.data;
};

/** GET /cd/item/detail/{itm_cd} — 품목 한 건 */
export const getItemDetail = async (itmCd: string): Promise<ItemDetail> => {
  const response = await apiClient.get(
    `/cd/item/detail/${encodeURIComponent(itmCd)}`,
  );
  const data = response.data;
  return Array.isArray(data) ? data[0] : data;
};
