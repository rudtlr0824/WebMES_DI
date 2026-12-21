import { apiClient } from "@/shared/lib";
import { type BaseResponse } from "@/shared/types/base-response";
import type {
  QltTmpBadKey,
  QltTmpBadListItem,
  QltTmpBadListParams,
  QltTmpBadWriteRequest,
  QltTmpListItem,
  QltTmpListParams,
  QltTmpUpdateRequest,
  QltTmpWriteResponse,
} from "../model/types";

/** 수입검사 목록 — [1700] 자재수입검사 · [1703] 수입검사 현황. 거래처 · 판정은 비우면 보내지 않는다 (전체) */
export const getQltTmpList = async ({
  coCd,
  insp_flg,
  ...required
}: QltTmpListParams): Promise<BaseResponse<QltTmpListItem[]>> => {
  const response = await apiClient.get("/qlt/tmp/list", {
    params: { ...required, coCd: coCd || undefined, insp_flg: insp_flg || undefined },
  });
  return response.data;
};

/** 수입검사 한 건의 불량유형 — [1700] 자재수입검사 아래 `불량 유형` */
export const getQltTmpBadList = async (
  params: QltTmpBadListParams,
): Promise<BaseResponse<QltTmpBadListItem[]>> => {
  const response = await apiClient.get("/qlt/tmp/bad/list", { params });
  return response.data;
};

/** 실패도 HTTP 200 에 rtnCd `ERR` 로 온다 — 서버 문구로 실패시킨다 */
const ensureOk = (result: QltTmpWriteResponse, fallback: string) => {
  if (result?.rtnCd !== "OK") throw new Error(result?.rtnMsg?.trim() || fallback);
  return result;
};

/** 수입검사 결과 저장 — 한 건을 통째로 바꾼다 (null 칸은 지워진다) */
export const updateQltTmp = async (body: QltTmpUpdateRequest) => {
  const response = await apiClient.put<QltTmpWriteResponse>("/qlt/tmp", body);
  return ensureOk(response.data, "수입검사를 저장하지 못했습니다.");
};

/** 불량 유형 추가 */
export const insertQltTmpBad = async (body: QltTmpBadWriteRequest) => {
  const response = await apiClient.post<QltTmpWriteResponse>("/qlt/tmp/bad", body);
  return ensureOk(response.data, "불량 유형을 추가하지 못했습니다.");
};

/** 불량 유형 수정 — 불량코드는 키라 바꿀 수 없다 (수량 · 비고만) */
export const updateQltTmpBad = async (body: QltTmpBadWriteRequest) => {
  const response = await apiClient.put<QltTmpWriteResponse>("/qlt/tmp/bad", body);
  return ensureOk(response.data, "불량 유형을 수정하지 못했습니다.");
};

/** 불량 유형 삭제 — 2026-10-26 부터 경로 끝에 구분(`gbn`)이 붙는다 */
export const deleteQltTmpBad = async ({ inspNo, inspSeq, badCd, gbn }: QltTmpBadKey) => {
  const path = [inspNo, String(inspSeq), badCd, gbn].map(encodeURIComponent).join("/");
  const response = await apiClient.delete<QltTmpWriteResponse>(`/qlt/tmp/bad/${path}`);
  return ensureOk(response.data, "불량 유형을 삭제하지 못했습니다.");
};
