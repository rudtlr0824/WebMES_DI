import { isAxiosError } from "axios";

/**
 * 서버가 준 안내 문구를 꺼낸다.
 *
 * 저장 실패를 화면에서 늘 "저장에 실패했습니다." 로만 알려 주면 무엇이
 * 잘못됐는지 알 수 없다 — 중복 코드처럼 사용자가 바로 고칠 수 있는 경우에는
 * 서버가 보낸 문구를 그대로 보여 주는 편이 낫다.
 *
 * FastAPI 는 `HTTPException` 을 `{detail: "..."}` 로 보낸다. 이 프로젝트의
 * 다른 응답은 `message` 또는 `rtnMsg` 를 쓴다 — 모두 받아 준다.
 *
 * 2026-09-30 백엔드가 공통 오류 처리를 붙였다 (S-2): 사용자에게 보여 줄 수
 * 있는 오류는 `detail` 에 문구를 (예: 409 "이미 등록된 코드입니다."),
 * 예상하지 못한 서버 오류는 `detail: "요청 처리 중 오류가 발생했습니다."` 를
 * 준다. "detail 이 있으면 알림/팝업에 표시해 달라" 는 요청이라 모든 저장·삭제
 * 실패 알림이 이 함수를 거친다.
 *
 * 다음은 보여 주지 않고 화면 문구(fallback)를 쓴다:
 * - 문자열 본문 — 예전 500 의 "Internal Server Error", 프록시 503 의 HTML 처럼
 *   사용자용 문구가 아니다.
 * - 422 검증 오류(`detail` 배열) — "Field required" 같은 영어 개발용 문구다.
 */
export function extractApiErrorMessage(
  error: unknown,
  fallback: string,
): string {
  const message = readServerMessage(error, fallback);
  // 5xx 는 화면 문제가 아니라 서버가 처리하지 못한 것 — 사용자가 프론트
  // 오류로 오해하지 않게 앞에 표시한다 (2026-10-07 요청 "500 이면 백엔드가
  // 안 된다는 걸 알 수 있게")
  const status = isAxiosError(error) ? error.response?.status : undefined;
  return status && status >= 500 ? `서버 오류(${status}): ${message}` : message;
}

function readServerMessage(error: unknown, fallback: string): string {
  if (!isAxiosError(error)) return fallback;
  const data = error.response?.data;
  if (!data || typeof data !== "object") return fallback;

  const body = data as Record<string, unknown>;
  const detail = body.detail;
  if (typeof detail === "string" && detail.trim()) return detail.trim();
  if (Array.isArray(detail)) return fallback;

  for (const key of ["message", "rtnMsg", "msg"]) {
    const value = body[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return fallback;
}
