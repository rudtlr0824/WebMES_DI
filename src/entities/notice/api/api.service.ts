import { apiClient, downloadApiFile } from "@/shared/lib";
import { type BaseResponse } from "@/shared/types/base-response";
import type {
  Notice,
  NoticeCode,
  NoticeDetail,
  NoticeInsertData,
  NoticeParams,
} from "../model/types";

/** GET /sys/notice — Get Notice List */
export const getNoticeList = async (
  params?: NoticeParams,
): Promise<BaseResponse<Notice[]>> => {
  const response = await apiClient.get("/sys/notice", { params });
  return response.data;
};

/** GET /sys/notice/{ntc_no} — Get Notice Detail */
export const getNoticeDetail = async (
  ntcNo: number,
  ntcCd: NoticeCode,
): Promise<BaseResponse<NoticeDetail>> => {
  const response = await apiClient.get(`/sys/notice/${ntcNo}`, { params: { ntcCd } });
  return response.data;
};

/**
 * POST /sys/notice — 공지 등록.
 * 필드 이름은 Swagger `NoticeInsertRequest` 그대로다. 2026-09-30 백엔드 배포로
 * 제목·내용은 수정(PUT)과 같은 titDesc / subjDesc 로 바뀌었고, 첨부파일은
 * 여전히 밑줄 표기(file_Nm / ntc_File)다.
 * 첨부파일은 base64 문자열(`ntc_File`)과 파일명(`file_Nm`)으로 나눠 보낸다.
 * 응답 data 의 `ntcNo` 로 저장한 공지를 바로 연다 (B6).
 */
export const postNotice = async (payload: {
  ntcCd: NoticeCode;
  titDesc: string;
  subjDesc: string;
  file_Nm?: string;
  ntc_File?: string;
}): Promise<BaseResponse<NoticeInsertData | null>> => {
  const response = await apiClient.post("/sys/notice", payload);
  return response.data;
};

/**
 * PUT /sys/notice/{ntc_no} — 공지 수정.
 * Swagger `NoticeUpdateRequest` 는 제목과 내용만 받는다 — 첨부파일은 아래 `…/file` API 로 따로 바꾼다.
 */
export const putNotice = async (
  ntcNo: number,
  payload: { ntcCd: NoticeCode; titDesc: string; subjDesc: string },
): Promise<BaseResponse<unknown>> => {
  const response = await apiClient.put(`/sys/notice/${ntcNo}`, payload);
  return response.data;
};

/** DELETE /sys/notice/{ntc_no} — 공지 삭제 */
export const deleteNotice = async (
  ntcNo: number,
  ntcCd: NoticeCode,
): Promise<BaseResponse<unknown>> => {
  const response = await apiClient.delete(`/sys/notice/${ntcNo}`, { params: { ntcCd } });
  return response.data;
};

/**
 * `apiClient` 의 기본 JSON 헤더로는 FormData 가 `{}` 로 바뀌어 파일이 빠진다 —
 * multipart 로 덮어쓰면 브라우저가 boundary 를 붙여 준다 (품목 이미지와 같은 처리).
 */
const MULTIPART_HEADERS = { "Content-Type": "multipart/form-data" };

/**
 * POST /sys/notice/{ntc_no}/file — 첨부파일 올리기 (multipart `file`).
 * 이미 파일이 있으면 새 파일로 바뀐다 (백엔드 안내 2026-10-15).
 */
export const postNoticeFile = async (
  ntcNo: number,
  ntcCd: NoticeCode,
  file: File,
): Promise<BaseResponse<unknown>> => {
  const body = new FormData();
  body.append("file", file);
  const response = await apiClient.post(`/sys/notice/${ntcNo}/file`, body, {
    headers: MULTIPART_HEADERS,
    params: { ntcCd },
  });
  return response.data;
};

/** DELETE /sys/notice/{ntc_no}/file — 첨부파일만 지운다 (제목·내용은 그대로) */
export const deleteNoticeFile = async (
  ntcNo: number,
  ntcCd: NoticeCode,
): Promise<BaseResponse<unknown>> => {
  const response = await apiClient.delete(`/sys/notice/${ntcNo}/file`, { params: { ntcCd } });
  return response.data;
};

/** GET /sys/notice/{ntc_no}/download — 첨부파일 내려받기 (B7) */
export const downloadNoticeFile = (ntcNo: number, ntcCd: NoticeCode, fileName: string) =>
  downloadApiFile(`/sys/notice/${ntcNo}/download?ntcCd=${ntcCd}`, fileName);
