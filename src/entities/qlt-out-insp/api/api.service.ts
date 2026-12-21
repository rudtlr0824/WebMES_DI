import { apiClient } from "@/shared/lib";
import { type BaseResponse } from "@/shared/types/base-response";
import type {
  QltSlOutInspListItem,
  QltSlOutInspListParams,
  QltSlOutInspUpdateRequest,
  QltSlOutInspUpdateResponse,
} from "../model/types";

/** 출하검사(출하 상세) 목록 — [1701] 출하검사 · [1704] 출하검사 현황 (수주일자 기간) */
export const getQltSlOutInspList = async (
  params: QltSlOutInspListParams,
): Promise<BaseResponse<QltSlOutInspListItem[]>> => {
  const response = await apiClient.get("/qlt/sl-out-insp/list", { params });
  return response.data;
};

/** 이 API 는 성공을 `OK` 가 아니라 `"1"` (`저장 처리되었습니다.`) 로 준다 — 2026-10-26 확인 */
const UPDATE_SUCCESS_CODES = new Set(["OK", "1"]);

/** 품질검사 결과 저장 — 실패도 HTTP 200 에 rtnCd 로 오므로 서버 문구로 실패시킨다 */
export const updateQltSlOutInsp = async (body: QltSlOutInspUpdateRequest) => {
  const response = await apiClient.put<QltSlOutInspUpdateResponse>("/qlt/sl-out-insp", body);
  const result = response.data;
  if (!UPDATE_SUCCESS_CODES.has(result?.rtnCd)) {
    throw new Error(result?.rtnMsg?.trim() || "출하검사를 저장하지 못했습니다.");
  }
  return result;
};
