import { apiClient } from "@/shared/lib";
import type {
  ProdOrderDtlCreateBody,
  ProdOrderDtlDeleteBody,
  ProdOrderDtlUpdateBody,
  ProdOrderDtlListItem,
  ProdOrderDtlListParams,
  ProdOrderMstListItem,
  ProdOrderMstListParams,
  ProdOrderMstListResponse,
} from "./types";

const PROD_ORDER_MST_LIST_PATH = "/man/prod/order/mst/list";
const PROD_ORDER_DTL_LIST_PATH = "/man/prod/order/dtl/list";
const PROD_ORDER_DTL_CREATE_PATH = "/man/prod/order/dtl/create";
const PROD_ORDER_DTL_UPDATE_PATH = "/man/prod/order/dtl/update";
const PROD_ORDER_DTL_DELETE_PATH = "/man/prod/order/dtl/delete";

function unwrapItems(body: unknown): ProdOrderMstListItem[] {
  if (Array.isArray(body)) return body as ProdOrderMstListItem[];
  if (!body || typeof body !== "object") return [];

  const rec = body as ProdOrderMstListResponse & { data?: unknown };
  if (Array.isArray(rec.items)) return rec.items;
  if (Array.isArray(rec.data)) return rec.data as ProdOrderMstListItem[];
  if (rec.data && typeof rec.data === "object") {
    const dataRec = rec.data as { items?: unknown };
    if (Array.isArray(dataRec.items)) return dataRec.items as ProdOrderMstListItem[];
  }
  return [];
}

export const getProdOrderMstList = async (
  params: ProdOrderMstListParams,
): Promise<ProdOrderMstListItem[]> => {
  const response = await apiClient.get<unknown>(PROD_ORDER_MST_LIST_PATH, { params });
  return unwrapItems(response.data);
};

function unwrapDtlItems(body: unknown): ProdOrderDtlListItem[] {
  if (Array.isArray(body)) return body as ProdOrderDtlListItem[];
  if (!body || typeof body !== "object") return [];
  const rec = body as { items?: unknown; data?: unknown };
  if (Array.isArray(rec.items)) return rec.items as ProdOrderDtlListItem[];
  if (Array.isArray(rec.data)) return rec.data as ProdOrderDtlListItem[];
  if (rec.data && typeof rec.data === "object") {
    const d = rec.data as { items?: unknown };
    if (Array.isArray(d.items)) return d.items as ProdOrderDtlListItem[];
  }
  return [];
}

export const getProdOrderDtlList = async (
  params: ProdOrderDtlListParams,
): Promise<ProdOrderDtlListItem[]> => {
  const query: Record<string, string | number> = {
    sl_rlse_no: params.sl_rlse_no,
    sl_rlse_seq: params.sl_rlse_seq,
  };
  if (params.chnl_cd?.trim()) query.chnl_cd = params.chnl_cd.trim();
  const response = await apiClient.get<unknown>(PROD_ORDER_DTL_LIST_PATH, {
    params: query,
  });
  return unwrapDtlItems(response.data);
};

export const createProdOrderDtl = async (
  body: ProdOrderDtlCreateBody,
): Promise<unknown> => {
  const response = await apiClient.post<unknown>(
    PROD_ORDER_DTL_CREATE_PATH,
    body,
  );
  return response.data;
};

export const updateProdOrderDtl = async (
  body: ProdOrderDtlUpdateBody,
): Promise<unknown> => {
  const response = await apiClient.put<unknown>(
    PROD_ORDER_DTL_UPDATE_PATH,
    body,
  );
  return response.data;
};

/** 삭제는 본문(lot_div_no, lot_div_seq)으로 대상을 받는다 */
export const deleteProdOrderDtl = async (
  body: ProdOrderDtlDeleteBody,
): Promise<unknown> => {
  const response = await apiClient.delete<unknown>(
    PROD_ORDER_DTL_DELETE_PATH,
    { data: body },
  );
  return response.data;
};
