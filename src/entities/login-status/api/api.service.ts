import { apiClient } from "@/shared/lib";
import type { BaseResponse } from "@/shared/types/base-response";
import type { LoginStatus, LoginStatusParams } from "../model/types";

export const getLoginStatusList = async (
  params: LoginStatusParams,
): Promise<BaseResponse<LoginStatus[]>> => {
  const response = await apiClient.get("/sys/login", { params });
  return response.data;
};
