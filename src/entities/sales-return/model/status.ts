import type { SalesReturnStatus } from "./types";

/**
 * 반품 상태 — 글자는 서버 이름(rtnStNm)을 그대로 쓴다. 색은 시안 [1303] 7347:44220:
 * 승인대기 #F9C851 / #FCF2DA · 승인완료 #10C469 / #CDF1DF · 취소 #FF5B5B / #F4D5D9.
 * (시안 글자는 C 를 `승인취소` 로 썼는데 서버 이름은 `신청취소` 다)
 */
export const RETURN_STATUS: Record<
  SalesReturnStatus,
  { label: string; tone: "wait" | "done" | "cancel" }
> = {
  R: { label: "승인대기", tone: "wait" },
  A: { label: "승인완료", tone: "done" },
  C: { label: "신청취소", tone: "cancel" },
};

/** 조회단 `반품상태` — 전체(값 없음) · R · A · C */
export const RETURN_STATUS_FILTER: { label: string; value: "" | SalesReturnStatus }[] = [
  { label: "전체", value: "" },
  { label: RETURN_STATUS.R.label, value: "R" },
  { label: RETURN_STATUS.A.label, value: "A" },
  { label: RETURN_STATUS.C.label, value: "C" },
];

export const isReturnStatus = (value: unknown): value is SalesReturnStatus =>
  value === "R" || value === "A" || value === "C";
