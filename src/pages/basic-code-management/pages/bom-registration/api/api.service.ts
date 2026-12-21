import { apiClient } from "@/shared/lib";
import { type BaseResponse } from "@/shared/types/base-response";
import type {
  BomListItem,
  BomDtlItem,
  BomInsertPayload,
  BomUpdatePayload,
  BomDeleteParams,
  CdItemOption,
} from "./types";

const BOM_PATH = "/cd/bom";
const ITEM_PATH = "/cd/item";

/** 응답이 raw array 또는 { data: [] } 형태 둘 다 대응 */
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

/** GET /cd/bom — 다단계 BOM 목록 (상위품번 = assy_cd) */
export const getBomList = async (assyCd: string): Promise<BomListItem[]> => {
  const response = await apiClient.get<unknown>(BOM_PATH, {
    params: { assy_cd: assyCd },
  });
  return unwrapList<BomListItem>(response.data);
};

/** GET /cd/bom/dtl — 품목 목록 (선택 행의 assy_cd) */
export const getBomDtlList = async (assyCd: string): Promise<BomDtlItem[]> => {
  const response = await apiClient.get<unknown>(`${BOM_PATH}/dtl`, {
    params: { assy_cd: assyCd },
  });
  return unwrapList<BomDtlItem>(response.data);
};

/** POST /cd/bom — Insert Bom */
export const insertBom = async (
  payload: BomInsertPayload,
): Promise<BaseResponse<unknown>> => {
  const response = await apiClient.post(BOM_PATH, payload);
  return response.data;
};

/** PUT /cd/bom — Update Bom */
export const updateBom = async (
  payload: BomUpdatePayload,
): Promise<BaseResponse<unknown>> => {
  const response = await apiClient.put(BOM_PATH, payload);
  return response.data;
};

/** DELETE /cd/bom — Delete Bom */
export const deleteBom = async (
  params: BomDeleteParams,
): Promise<BaseResponse<unknown>> => {
  const response = await apiClient.delete(BOM_PATH, { params });
  return response.data;
};

/** GET /cd/item?itmGrpClssCd= — 분류별 품번 목록 (상위품번 / 품번 콤보) */
export const getItemListByClass = async (
  itmGrpClssCd: string,
): Promise<CdItemOption[]> => {
  const clss = itmGrpClssCd?.trim() ?? "";
  const response = await apiClient.get<unknown>(ITEM_PATH, {
    params: clss ? { itmGrpClssCd: clss } : undefined,
  });
  return unwrapList<CdItemOption>(response.data);
};
