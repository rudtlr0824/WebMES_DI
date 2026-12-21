import { apiClient } from "@/shared/lib";
import type { BaseResponse } from "@/shared/types/base-response";
import type { Combo } from "./types";

export const getComboList = async (): Promise<BaseResponse<Combo[]>> => {
  const response = await apiClient.get("/cd/itm-call");
  return response.data;
};
