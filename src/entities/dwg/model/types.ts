/*
 * 도면관리 `/dwg/*` — 경식님 2026-10-23 노션 답변 ([Back] 백엔드 확인 요청 정리 (2026-10-21) 9번).
 * 파일은 application/json 안의 표준 Base64 문자열로 주고받는다 (multipart 아님).
 * 수정(PUT)은 생략한 칸을 그대로 두고, null 을 보내면 422 — 바뀐 칸만 보낸다.
 */

/** 이력 목록 응답 — `{ items, count }` */
export type DwgListResponse<T> = {
  items?: T[] | null;
  count?: number | null;
};

/** 쓰기 응답 — 실패도 HTTP 200 + rtn_cd / rtn_msg 로 온다 */
export type DwgWriteResponse = {
  rtn_cd?: string | null;
  rtn_msg?: string | null;
};

/**
 * 도면 이력 종류 — 네 이력 표는 칸 이름만 다르고 쓰는 법이 같다.
 * - `eq` [1803] 설비도면 (`/dwg/eq/dwg/*`, 설비번호)
 * - `itmDwg` [1802] 제품도면 (`/dwg/itm/dwg/dtl/*`, 품번)
 * - `itmSop` [1802] 작업표준서 (`/dwg/itm/sop/*`, 품번)
 * - `mold` 금형도면 (`/dwg/mold/dwg/*`, 금형번호)
 */
export type DwgKind = "eq" | "itmDwg" | "itmSop" | "mold";

/** 이력 한 줄 — 종류마다 다른 칸 이름을 화면용으로 맞춘 것 */
export type DwgHistoryItem = {
  /** 이력 순번 — 수정 · 삭제 키 */
  seq: number | null;
  /** 등록일시 (`cre_dt`) */
  createdAt: string;
  /** 등록자 아이디 (`cre_usr_id`) */
  createdBy: string;
  /** 도면명 · 작업표준서명 */
  name: string;
  /** 비고 · 설명 */
  note: string;
  fileName: string;
  /** 파일 내용 — 표준 Base64 */
  fileBase64: string;
};

/** 등록 — 이름 · 파일 · 비고. 키(설비번호 · 품번 · 금형번호)는 따로 받는다 */
export type DwgHistoryCreate = {
  name: string;
  note: string;
  fileName: string;
  fileBase64: string;
};

/** 수정 — 바뀐 칸만 넣는다 (null 금지) */
export type DwgHistoryUpdate = {
  seq: number;
  name?: string;
  note?: string;
  fileName?: string;
  fileBase64?: string;
};

/** `GET /dwg/itm/mst/list` — [1802] 품목도면관리 위 품목 목록 한 줄 */
export type DwgItmMstItem = {
  rn?: number | null;
  itm_cd?: string | null;
  itm_nm?: string | null;
  itm_sz_nm?: string | null;
  gbn?: string | null;
  n1st_itm_grp_cd?: string | null;
  n1st_itm_grp_nm?: string | null;
  dwg_nm?: string | null;
  dwg_file_nm?: string | null;
  dwg_rmk?: string | null;
};
