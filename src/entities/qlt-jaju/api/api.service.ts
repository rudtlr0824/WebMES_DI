import { apiClient } from "@/shared/lib";
import { type BaseResponse } from "@/shared/types/base-response";
import type {
  QltJajuBarChartItem,
  QltJajuCardChart,
  QltJajuChartParams,
  QltJajuWorkItem,
  QltJajuWorkParams,
  QltJaju,
  QltJajuDtl,
  QltJajuDtlParams,
  PutQltJajuBody,
  PostQltJajuBody,
  RequestParams,
} from "../model/types";

export const getQltJajuList = async (
  params?: RequestParams,
): Promise<BaseResponse<QltJaju[]>> => {
  const response = await apiClient.get("/qlt/jaju-his", { params });
  return response.data;
};

export const getQltJajuDtlList = async (
  params: QltJajuDtlParams,
): Promise<BaseResponse<QltJajuDtl[]>> => {
  const response = await apiClient.get("/qlt/jaju-dtl", { params });
  return response.data;
};

export const putQltJaju = async (
  body: PutQltJajuBody,
): Promise<BaseResponse<unknown>> => {
  const response = await apiClient.put("/qlt/jaju", body);
  return response.data;
};

export const postQltJaju = async (
  body: PostQltJajuBody,
): Promise<BaseResponse<unknown>> => {
  const response = await apiClient.post("/qlt/jaju", body);
  return response.data;
};

/** 자주검사현황 — 카드 · 도넛 (기간 안의 건수) */
export const getQltJajuCardChart = async (
  params: QltJajuChartParams,
): Promise<BaseResponse<QltJajuCardChart>> => {
  const response = await apiClient.get("/qlt/jaju-card-chart", { params });
  return response.data;
};

/** 자주검사현황 — 월별 막대 */
export const getQltJajuBarChart = async (
  params: QltJajuChartParams,
): Promise<BaseResponse<QltJajuBarChartItem[]>> => {
  const response = await apiClient.get("/qlt/jaju-bar-chart", { params });
  return response.data;
};

/** [1706] 상단 — 생산실적 · 재공품 목록 (검사이력 `jaju-his` 대신) */
export const getQltJajuWorkList = async (
  params: QltJajuWorkParams,
): Promise<BaseResponse<QltJajuWorkItem[]>> => {
  const response = await apiClient.get("/qlt/jaju/work/list", { params });
  return response.data;
};
