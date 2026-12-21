import { apiClient } from "@/shared/lib";
import type { MaterialItemsResponse } from "./types";

export const getMaterialItemsList = async (
  itmCd: string,
): Promise<MaterialItemsResponse> => {
  const response = await apiClient.get(`/cd/mtrl/itm/list`, {
    params: { itm_cd: itmCd },
  });
  return response.data;
};
