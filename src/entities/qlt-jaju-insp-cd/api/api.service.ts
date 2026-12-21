import { apiClient } from "@/shared/lib";
import type { BaseResponse } from "@/shared/types/base-response";
import type {
  JajuImgParams,
  JajuImgResponse,
  JajuInspCd,
  JajuInspCdParams,
  JajuImgUploadBody,
  JajuInspDelBody,
  JajuInspInsRow,
  JajuInspUpdRow,
  JajuMutationResponse,
} from "../model/types";

export const getJajuInspCdList = async (
  params: JajuInspCdParams,
): Promise<BaseResponse<JajuInspCd[]>> => {
  const response = await apiClient.get("/qlt/jaju-insp-cd", { params });
  return response.data;
};

export const getJajuImg = async (
  params: JajuImgParams,
): Promise<BaseResponse<JajuImgResponse[]>> => {
  const response = await apiClient.get("/qlt/jaju-img", { params });
  return response.data;
};

export const postJajuInspIns = async (
  body: JajuInspInsRow,
): Promise<BaseResponse<JajuMutationResponse>> => {
  const response = await apiClient.post("/qlt/jaju-insp-ins", body);
  return response.data;
};

export const putJajuInspUpd = async (
  body: JajuInspUpdRow,
): Promise<BaseResponse<JajuMutationResponse>> => {
  const response = await apiClient.put("/qlt/jaju-insp-upd", body);
  return response.data;
};

export const deleteJajuInspDel = async (
  body: JajuInspDelBody,
): Promise<BaseResponse<JajuMutationResponse>> => {
  const response = await apiClient.delete("/qlt/jaju-insp-del", { data: body });
  return response.data;
};

export const postJajuImg = async (
  body: JajuImgUploadBody,
): Promise<BaseResponse<JajuMutationResponse>> => {
  const response = await apiClient.post("/qlt/jaju-img", body);
  return response.data;
};

export const deleteJajuImg = async (
  params: JajuImgParams,
): Promise<BaseResponse<JajuMutationResponse>> => {
  // The endpoint expects itmCd in the request body, not as a query param.
  const response = await apiClient.delete("/qlt/jaju-img-del", {
    data: params,
  });
  return response.data;
};
