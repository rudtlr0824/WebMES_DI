import { apiClient, downloadApiFile } from "@/shared/lib";
import { type BaseResponse } from "@/shared/types/base-response";
import type {
  Request,
  RequestDetail,
  RequestInsertData,
  RequestParams,
} from "../model/types";

/** GET /sys/request — Get Rqst List */
export const getRequestList = async (
  params?: RequestParams,
): Promise<BaseResponse<Request[]>> => {
  const response = await apiClient.get("/sys/request", { params });
  return response.data;
};

/** GET /sys/request/{ntc_no} — Get Rqst Detail */
export const getRequestDetail = async (
  ntcNo: number,
): Promise<BaseResponse<RequestDetail>> => {
  const response = await apiClient.get(`/sys/request/${ntcNo}`);
  return response.data;
};

/**
 * POST /sys/request — 개발요청 등록.
 * 필드 이름은 Swagger `RqstInsertRequest` 그대로다.
 * 첨부파일은 base64 문자열(`ntcFile`)과 파일명(`fileNm`)으로 나눠 보낸다.
 * 응답 data 의 `ntcNo` 로 저장한 요청을 바로 연다 (B6).
 */
export const postRequest = async (payload: {
  titDesc: string;
  subjDesc: string;
  fileNm?: string;
  ntcFile?: string;
}): Promise<BaseResponse<RequestInsertData | null>> => {
  const response = await apiClient.post("/sys/request", payload);
  return response.data;
};

/**
 * PUT /sys/request/{ntc_no} — 개발요청 제목·내용·상태 수정.
 * Swagger `RqstUpdateRequest`: `titDesc`·`subjDesc` 필수, `ntcStsCd` 선택 (2026-10-13 확인 —
 * 예전에는 상태 필드가 없었다).
 * 상태만 바꿀 때도 제목·내용을 함께 보내야 한다.
 */
export const putRequest = async (
  ntcNo: number,
  payload: { titDesc: string; subjDesc: string; ntcStsCd?: string | null },
): Promise<BaseResponse<unknown>> => {
  const response = await apiClient.put(`/sys/request/${ntcNo}`, payload);
  return response.data;
};

/**
 * PUT /sys/request/{ntc_no}/answer — 개발요청 답변 저장·수정.
 * Swagger `RqstAnsUpdateRequest` 는 답변 내용(`ntcAnsDesc`) 하나만 받는다.
 * 저장한 답변은 상세조회(GET /sys/request/{ntc_no})의 `ntcAnsDesc` 로 돌아온다.
 */
export const putRequestAnswer = async (
  ntcNo: number,
  ntcAnsDesc: string,
): Promise<BaseResponse<unknown>> => {
  const response = await apiClient.put(`/sys/request/${ntcNo}/answer`, {
    ntcAnsDesc,
  });
  return response.data;
};

/**
 * `apiClient` 의 기본 JSON 헤더로는 FormData 가 `{}` 로 바뀌어 파일이 빠진다 —
 * multipart 로 덮어쓰면 브라우저가 boundary 를 붙여 준다 (품목 이미지와 같은 처리).
 */
const MULTIPART_HEADERS = { "Content-Type": "multipart/form-data" };

/**
 * POST /sys/request/{ntc_no}/file — 첨부파일 올리기 (multipart `file`).
 * 이미 파일이 있으면 새 파일로 바뀐다 (백엔드 안내 2026-10-15).
 */
export const postRequestFile = async (
  ntcNo: number,
  file: File,
): Promise<BaseResponse<unknown>> => {
  const body = new FormData();
  body.append("file", file);
  const response = await apiClient.post(`/sys/request/${ntcNo}/file`, body, {
    headers: MULTIPART_HEADERS,
  });
  return response.data;
};

/** DELETE /sys/request/{ntc_no}/file — 첨부파일만 지운다 (제목·내용·답변은 그대로) */
export const deleteRequestFile = async (
  ntcNo: number,
): Promise<BaseResponse<unknown>> => {
  const response = await apiClient.delete(`/sys/request/${ntcNo}/file`);
  return response.data;
};

/** GET /sys/request/{ntc_no}/download — 첨부파일 내려받기 (B7) */
export const downloadRequestFile = (ntcNo: number, fileName: string) =>
  downloadApiFile(`/sys/request/${ntcNo}/download`, fileName);
