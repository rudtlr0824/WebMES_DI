/** Query params for GET /sys/request (Get Rqst List) */
export type RequestParams = Partial<{
  fm_dt: string;
  to_dt: string;
}>;

/** List item from GET /sys/request */
export type Request = {
  rn: number;
  /** 상태 코드 — `PUT /sys/request/{ntc_no}` 의 `ntcStsCd` 로 바꾼다 */
  ntcStsCd: string | null;
  /** 상태 이름 (신청접수 · 진행중 · 완료) — 목록에는 코드 대신 이 값을 보인다 */
  ntcStsNm?: string | null;
  ntcNo: number;
  titDesc: string;
  creDt: string;
};

/** Detail from GET /sys/request/{ntc_no} */
export type RequestDetail = {
  creUsrNm: string;
  creDt: string;
  updDt: string;
  subjDesc: string;
  ntcStsCd?: string | null;
  ntcStsNm?: string | null;
  /** 답변 — 저장된 답변이 없으면 null (2026-09-30 백엔드 추가) */
  ntcAnsDesc?: string | null;
  /** 첨부파일 이름 — 없으면 null (B7, 2026-10-09 백엔드 추가) */
  fileNm?: string | null;
  /** 내려받기 경로 `/sys/request/{ntc_no}/download` — 파일이 없으면 null */
  downloadUrl?: string | null;
};

/** POST /sys/request 응답의 data — 새 요청 번호 (B6, 2026-10-09 백엔드 추가) */
export type RequestInsertData = {
  ntcNo: number;
};
