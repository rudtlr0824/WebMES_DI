/**
 * 게시글 구분 — 같은 `/sys/notice` API 를 A 공지사항 · C 게시판이 나눠 쓴다
 * (경식님 2026-10-23 노션 #8: 게시판 전용 API 는 없다). 목록은 생략하면 A,
 * 상세 · 수정 · 삭제 · 첨부파일은 생략하면 서버가 DB 에서 확인한다
 */
export type NoticeCode = "A" | "C";

/** Query params for GET /sys/notice (Get Notice List) — `ntc_cd` 는 예전 이름이라 `ntcCd` 를 쓴다 */
export type NoticeParams = Partial<{
  ntcCd: NoticeCode;
  fm_dt: string;
  to_dt: string;
}>;

/** List item from GET /sys/notice */
export type Notice = {
  rn: number;
  ntcNo: number;
  titDesc: string;
  creDt: string;
};

/** Detail from GET /sys/notice/{ntc_no} */
export type NoticeDetail = {
  creUsrNm: string;
  creDt: string;
  updDt: string;
  subjDesc: string;
  /** 첨부파일 이름 — 없으면 null (B7, 2026-10-09 백엔드 추가) */
  fileNm?: string | null;
  /** 내려받기 경로 `/sys/notice/{ntc_no}/download` — 파일이 없으면 null */
  downloadUrl?: string | null;
};

/** POST /sys/notice 응답의 data — 새 공지 번호 (B6, 2026-10-09 백엔드 추가) */
export type NoticeInsertData = {
  ntcNo: number;
};
