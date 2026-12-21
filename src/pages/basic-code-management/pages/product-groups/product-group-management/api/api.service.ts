import { apiClient } from "@/shared/lib";
import { type BaseResponse } from "@/shared/types/base-response";
import type { ItemGroupItem, ItemGroupWritePayload } from "./types";

const ITEM_GROUP_PATH = "/cd/item-group";
const ITEM_GROUP_DETAIL_PATH = "/cd/item-group-detail";

function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (
    body &&
    typeof body === "object" &&
    "data" in body &&
    Array.isArray((body as { data: unknown }).data)
  ) {
    return (body as { data: T[] }).data;
  }
  return [];
}

/** GET /cd/item-group — 대분류 목록 (itmGrpClssCd: 그룹구분, ""=전체) */
export const getItemGroupList = async (
  itmGrpClssCd: string,
): Promise<ItemGroupItem[]> => {
  const response = await apiClient.get<unknown>(ITEM_GROUP_PATH, {
    params: { itmGrpClssCd },
  });
  return unwrapList<ItemGroupItem>(response.data);
};

/** GET /cd/item-group-detail/{n1st_itm_grp_cd} — 선택 대분류의 중분류 목록 */
export const getItemGroupDetailList = async (
  n1stItmGrpCd: string,
  itmGrpClssCd: string,
): Promise<ItemGroupItem[]> => {
  const response = await apiClient.get<unknown>(
    `${ITEM_GROUP_DETAIL_PATH}/${encodeURIComponent(n1stItmGrpCd)}`,
    { params: { itmGrpClssCd } },
  );
  return unwrapList<ItemGroupItem>(response.data);
};

/** POST /cd/item-group — Insert */
export const createItemGroup = async (
  payload: ItemGroupWritePayload,
): Promise<BaseResponse<unknown>> => {
  const response = await apiClient.post(ITEM_GROUP_PATH, payload);
  return response.data;
};

/** PUT /cd/item-group — Update */
export const updateItemGroup = async (
  payload: ItemGroupWritePayload,
): Promise<BaseResponse<unknown>> => {
  const response = await apiClient.put(ITEM_GROUP_PATH, payload);
  return response.data;
};
