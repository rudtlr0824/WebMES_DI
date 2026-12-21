import { apiClient } from "@/shared/lib";
import type {
  MtrlCalcDtlListItem,
  MtrlCalcDtlListParams,
  MtrlCalcMstListItem,
  MtrlMrpCalcPayload,
  MtrlMrpCalcResult,
  SlMstListItem,
  SlMstListParams,
} from "./types";

const SL_MST_LIST = "/sal/sl/mst/list";
const CALC_MST = "/pur/mtrl/calc/mst";
const CALC_DTL = "/pur/mtrl/calc/dtl";
const MRP_CALC = "/pur/mtrl/mrp/calc";

/** 응답 봉투가 `{items: [...]}` 라 목록만 꺼낸다 */
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const rec = body as { items?: unknown; data?: unknown };
  if (Array.isArray(rec.items)) return rec.items as T[];
  if (Array.isArray(rec.data)) return rec.data as T[];
  return [];
}

export const getSlMstList = async (
  params: SlMstListParams,
): Promise<SlMstListItem[]> => {
  const response = await apiClient.get<unknown>(SL_MST_LIST, { params });
  return unwrapList<SlMstListItem>(response.data);
};

export const getMtrlCalcMstList = async (
  slRlseNo: string,
): Promise<MtrlCalcMstListItem[]> => {
  const response = await apiClient.get<unknown>(
    `${CALC_MST}/${encodeURIComponent(slRlseNo)}`,
  );
  return unwrapList<MtrlCalcMstListItem>(response.data);
};

export const getMtrlCalcDtlList = async ({
  sl_rlse_no,
  a_sl_rlse_seq,
}: MtrlCalcDtlListParams): Promise<MtrlCalcDtlListItem[]> => {
  const response = await apiClient.get<unknown>(
    `${CALC_DTL}/${encodeURIComponent(sl_rlse_no)}`,
    { params: a_sl_rlse_seq ? { a_sl_rlse_seq } : undefined },
  );
  return unwrapList<MtrlCalcDtlListItem>(response.data);
};

export const postMtrlMrpCalc = async (
  payload: MtrlMrpCalcPayload,
): Promise<MtrlMrpCalcResult> => {
  const response = await apiClient.post<MtrlMrpCalcResult>(MRP_CALC, payload);
  return response.data;
};
