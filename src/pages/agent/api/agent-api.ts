import { SseParser, type SseEvent } from "./sse";

/**
 * 에이전트(챗봇) API — 노션 [Back] 에이전트(챗봇) 기능 연동 요청 (2026-10-27).
 *
 * - 개발: `/proxy/agent` → Vite 프록시가 에이전트 서버로 넘기면서 키를 붙인다
 *   (`.env.local` 의 AGENT_API_URL · AGENT_API_KEY, vite.config.ts).
 * - 배포: `VITE_AGENT_API_URL` 이 있으면 그 주소로 바로 보내고, `VITE_AGENT_API_KEY` 가
 *   있으면 브라우저가 키를 붙인다 (김진기 2026-10-28: 키 위치는 상관없다 — 나중에 인증은
 *   백엔드로 옮긴다). 없으면 같은 서버의 `/proxy/agent` 로 보낸다.
 */
const BASE_URL = (import.meta.env.VITE_AGENT_API_URL || "/proxy/agent").replace(
  /\/+$/,
  "",
);
const API_KEY = import.meta.env.VITE_AGENT_API_KEY as string | undefined;

const SESSIONS = "/api/v2/agent/sessions";

/* ---------- 서버 모양 (명세의 예시 — 백엔드가 바뀌는 중이라 모르는 필드도 받는다) ---------- */

export type AgentSession = {
  id: string;
  title?: string | null;
  status?: string;
  created_at?: string;
  updated_at?: string;
  [key: string]: unknown;
};

export type AgentServerMessage = {
  id: number | string;
  session_id?: string;
  role: "user" | "assistant" | string;
  content: string | null;
  created_at?: string;
  /** 답변의 표 · SQL 도 여기 남는다 — content 만 읽으면 빠진다 (명세 4) */
  meta?: Record<string, unknown> | null;
};

export type AgentSessionDetail = {
  session: AgentSession;
  messages: AgentServerMessage[];
  proposals?: unknown[];
  executions?: unknown[];
};

/* ---------- 오류 ---------- */

/** HTTP 오류 — 화면에 보일 문구와 상태 코드 */
export class AgentApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "AgentApiError";
    this.status = status;
  }
}

/** `detail` 은 문자열 · 객체 · 검증 오류 배열일 수 있다 (명세 9) */
const detailText = (detail: unknown): string => {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((item) =>
        item && typeof item === "object" && "msg" in item
          ? String(item.msg)
          : "",
      )
      .filter(Boolean)
      .join(", ");
  }
  if (detail && typeof detail === "object" && "message" in detail) {
    return String((detail as { message: unknown }).message);
  }
  return "";
};

/** 명세 9 의 상태별 안내 */
const statusMessage = (status: number, retryAfter: string | null) => {
  switch (status) {
    case 401:
      return "에이전트 API 키가 없거나 올바르지 않습니다.";
    case 403:
      return "이 API 키로는 사용할 수 없는 요청입니다.";
    case 404:
      return "대화를 찾을 수 없습니다.";
    case 409:
      return "이전 답변을 처리하는 중입니다. 잠시 후 다시 시도해 주세요.";
    case 422:
      return "질문 형식이 올바르지 않습니다. (1~2000자)";
    case 429:
      return retryAfter
        ? `요청이 많습니다. ${retryAfter}초 후 다시 시도해 주세요.`
        : "요청이 많습니다. 잠시 후 다시 시도해 주세요.";
    default:
      return "에이전트 서버에 연결할 수 없습니다.";
  }
};

const toApiError = async (response: Response) => {
  let detail = "";
  try {
    const body: unknown = await response.json();
    if (body && typeof body === "object" && "detail" in body) {
      detail = detailText((body as { detail: unknown }).detail);
    }
  } catch {
    // 본문이 JSON 이 아니면 상태 문구만
  }
  const base = statusMessage(
    response.status,
    response.headers.get("Retry-After"),
  );
  // 5xx · 401 은 서버 문구보다 안내가 낫다 — 그 밖은 서버가 준 이유를 덧붙인다
  const withDetail = detail && response.status >= 403 && response.status < 500;
  return new AgentApiError(
    response.status,
    withDetail ? `${base} (${detail})` : base,
  );
};

/** 연결 자체가 안 될 때 (프록시 · 터널이 닫힘) */
export const NETWORK_ERROR = "에이전트 서버에 연결할 수 없습니다.";

const request = async (path: string, init: RequestInit = {}) => {
  const headers = new Headers(init.headers);
  if (init.body) headers.set("Content-Type", "application/json");
  // 브라우저가 키를 붙이는 배포 — `Bearer` 가 아니라 `ApiKey` (명세 1)
  if (API_KEY) headers.set("Authorization", `ApiKey ${API_KEY}`);
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, { ...init, headers });
  } catch {
    throw new AgentApiError(0, NETWORK_ERROR);
  }
  if (!response.ok) throw await toApiError(response);
  return response;
};

const requestJson = async <T>(path: string, init?: RequestInit): Promise<T> =>
  (await request(path, init)).json() as Promise<T>;

/* ---------- API ---------- */

/** 최근 대화 — limit 1~100 (명세 3) */
export const getSessions = async (limit = 50) =>
  (
    await requestJson<{ sessions?: AgentSession[] }>(
      `${SESSIONS}?limit=${limit}`,
    )
  ).sessions ?? [];

/** 새 대화 — title 은 80자까지 (명세 3) */
export const createSession = (title: string) =>
  requestJson<AgentSession>(SESSIONS, {
    method: "POST",
    body: JSON.stringify({ title: title.slice(0, 80) }),
  });

/** 대화 복원 — 메시지는 최근 200개, 시간순 (명세 4) */
export const getSessionDetail = (sessionId: string) =>
  requestJson<AgentSessionDetail>(
    `${SESSIONS}/${encodeURIComponent(sessionId)}`,
  );

/** 대화 삭제 — 답변 처리 중이면 409 (명세 8) */
export const deleteSession = (sessionId: string) =>
  requestJson<{ ok: boolean }>(`${SESSIONS}/${encodeURIComponent(sessionId)}`, {
    method: "DELETE",
  });

/**
 * 질문을 보내고 SSE 로 답을 받는다 (명세 5 Option B · 6). 이벤트마다 `onEvent` 를 부른다.
 * HTTP 오류는 스트림 전에 AgentApiError 로, 스트림 안의 오류는 `error` 이벤트로 온다.
 */
export const streamMessage = async (
  sessionId: string,
  message: string,
  onEvent: (event: SseEvent) => void,
  signal?: AbortSignal,
) => {
  const response = await request(
    `${SESSIONS}/${encodeURIComponent(sessionId)}/messages/stream`,
    {
      method: "POST",
      headers: { Accept: "text/event-stream" },
      body: JSON.stringify({ message }),
      signal,
    },
  );
  if (!response.body) throw new AgentApiError(0, NETWORK_ERROR);

  const parser = new SseParser();
  const decoder = new TextDecoder();
  const reader = response.body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parser.push(decoder.decode(value, { stream: true })).forEach(onEvent);
    }
  } catch {
    // 스트림 도중 끊김 — 서버는 질문을 이미 저장했을 수 있다 (명세 9)
    throw new AgentApiError(0, NETWORK_ERROR);
  }
  parser.push(decoder.decode()).forEach(onEvent);
  parser.flush().forEach(onEvent);
};
