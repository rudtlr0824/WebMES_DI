import { apiClient } from "@/shared/lib";
import { type BaseResponse } from "@/shared/types/base-response";
import type {
  QltEtcInspListItem,
  QltEtcInspListParams,
  QltEtcInspUpdateRequest,
  QltEtcInspUpdateResponse,
} from "../model/types";

/** 계획생산 작업검사 목록 — [1702] · [1705] (판정은 비우면 보내지 않는다) */
export const getQltEtcInspList = async ({
  insp_flg,
  ...params
}: QltEtcInspListParams): Promise<BaseResponse<QltEtcInspListItem[]>> => {
  const response = await apiClient.get("/qlt/etc-insp/list", {
    params: insp_flg ? { ...params, insp_flg } : params,
  });
  return response.data;
};

/** 같은 묶음의 `PUT /qlt/sl-out-insp` 는 성공을 "1" 로 줬다 — 둘 다 성공으로 본다 */
const UPDATE_SUCCESS_CODES = new Set(["OK", "1"]);

/** 품질검사 결과 저장 — 실패도 HTTP 200 에 rtnCd 로 오므로 서버 문구로 실패시킨다 */
export const updateQltEtcInsp = async (body: QltEtcInspUpdateRequest) => {
  const response = await apiClient.put<QltEtcInspUpdateResponse>("/qlt/etc-insp", body);
  const result = response.data;
  if (!UPDATE_SUCCESS_CODES.has(result?.rtnCd)) {
    throw new Error(result?.rtnMsg?.trim() || "품질검사를 저장하지 못했습니다.");
  }
  return result;
};
