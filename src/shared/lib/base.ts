import axios, {
  type AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from "axios";
import { toast } from "sonner";
import { API_URL } from "@/shared/config";
import { useAuthStore } from "@/entities/auth";

const AUTH_REFRESH_PATH = "/auth/refresh";
const AUTH_LOGIN_PATH = "/auth/login";

/** 401 da bir nechta so'rov bir vaqtda refresh chaqirmasligi uchun */
let refreshPromise: Promise<boolean> | null = null;

/** 세션 만료 알림은 하나만 — 동시에 실패한 요청이 여러 개여도 겹치지 않는다 */
const SESSION_EXPIRED_TOAST_ID = "auth-session-expired";

type RefreshFailure = { status?: number; code?: string; detail?: string };

/**
 * 서버가 세션을 끝냈다는 401 코드 (E1, 2026-10-09 백엔드).
 * 한 계정은 한 곳에서만 로그인된다 — 같은 계정으로 다른 곳에서 로그인하면
 * 이전 세션의 요청은 `401 {detail: {rtnCd: "SESSION_REPLACED", rtnMsg}}` 를
 * 받는다. 갱신 토큰도 같은 세션이라 막혀 있으니 갱신하지 않고 바로 로그인
 * 화면으로 보낸다. 예전에는 갱신을 시도했다가 "로그인이 만료되었습니다
 * (HTTP 401)" 로만 끝나 사용자가 이유를 알 수 없었다.
 */
const SESSION_ENDED_CODES = new Set(["SESSION_REPLACED", "SESSION_INVALID"]);
const SESSION_ENDED_FALLBACK: Record<string, string> = {
  SESSION_REPLACED: "다른 곳에서 로그인되어 로그아웃되었습니다.",
  SESSION_INVALID: "로그인 세션이 종료되었습니다.",
};

/**
 * 인증 오류 본문에서 코드와 문구를 꺼낸다. 서버는 세 모양으로 보낸다:
 * - `{detail: {rtnCd, rtnMsg}}` — 세션 종료 (SESSION_REPLACED …)
 * - `{detail: "..."}` — 잘못된·만료된 액세스 토큰 (이때는 갱신한다)
 * - `{rtnCd, rtnMsg}` — 토큰 갱신 실패 (INVALID_TOKEN …)
 */
function readAuthError(data: unknown): { code?: string; message?: string } {
  if (!data || typeof data !== "object") return {};
  const body = data as Record<string, unknown>;
  const detail = body.detail;
  if (typeof detail === "string") return { message: detail };
  const source =
    detail && typeof detail === "object"
      ? (detail as Record<string, unknown>)
      : body;
  return {
    code: typeof source.rtnCd === "string" ? source.rtnCd : undefined,
    message: typeof source.rtnMsg === "string" ? source.rtnMsg : undefined,
  };
}

const isSessionEnded = (code?: string) =>
  code != null && SESSION_ENDED_CODES.has(code);

/**
 * 토큰 갱신이 안 돼 로그아웃할 때 이유를 알린다.
 *
 * 2026-10-07 재테스트 Q2: "잠시 쉬었다가 버튼을 누르면 로그아웃된다" — 액세스
 * 토큰(약 60분)이 끝난 뒤 갱신이 실패하면 아무 안내 없이 로그인 화면으로
 * 갔다. 사용자는 이유를 모르고, 우리도 서버가 무엇을 돌려줬는지 알 수 없었다.
 * 이제 서버 응답(HTTP 상태 · detail/rtnMsg)을 알림에 적는다 — 다음에 같은 일이
 * 생기면 알림 문구로 원인을 확인할 수 있다.
 *
 * 예전에는 일부 경로에서 window.location.href 로 페이지를 새로 불러와 알림이
 * 사라졌다. 인증만 지우면 ProtectedRoutes 가 /login 으로 보낸다.
 */
function expireSession(failure: RefreshFailure) {
  // 세션이 끝난 경우(다른 곳에서 로그인 등)는 서버 문구를 제목으로 보여 준다
  if (isSessionEnded(failure.code)) {
    console.warn("[auth] session ended", failure);
    toast.error(failure.detail || SESSION_ENDED_FALLBACK[failure.code!], {
      id: SESSION_EXPIRED_TOAST_ID,
      duration: 15_000,
      description: "다시 로그인해 주세요.",
    });
    useAuthStore.getState().clearAuth();
    return;
  }
  const reason = [
    failure.status ? `HTTP ${failure.status}` : null,
    failure.detail || null,
  ]
    .filter(Boolean)
    .join(" · ");
  console.warn("[auth] token refresh failed", failure);
  toast.error("로그인이 만료되었습니다", {
    id: SESSION_EXPIRED_TOAST_ID,
    duration: 15_000,
    description: `다시 로그인해 주세요.${reason ? ` (${reason})` : ""}`,
  });
  useAuthStore.getState().clearAuth();
}

async function doRefresh(): Promise<boolean> {
  const refreshToken = useAuthStore.getState().refreshToken;
  if (!refreshToken) {
    expireSession({ detail: "refresh token 없음" });
    return false;
  }
  const base = (typeof API_URL === "string" && API_URL) || "";
  const url = `${base.replace(/\/$/, "")}${AUTH_REFRESH_PATH}`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    const data = (await res.json().catch(() => null)) as {
      accessToken?: string;
      refreshToken?: string;
    } | null;
    if (res.ok && data?.accessToken && data?.refreshToken) {
      const current = useAuthStore.getState().user;
      useAuthStore.getState().setAuth({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        user: current ?? { usrId: "", usrN1stNm: "" },
      });
      return true;
    }
    const { code, message } = readAuthError(data);
    expireSession({ status: res.status, code, detail: message });
  } catch (error) {
    expireSession({ detail: `서버에 연결할 수 없습니다 (${String(error)})` });
  }
  return false;
}

/** 공유 갱신 — 동시에 여러 곳에서 불러도 갱신 요청은 한 번만 나간다 */
function refreshOnce(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = doRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

/** 이보다 적게 남았으면 화면으로 돌아왔을 때 미리 갱신한다 */
const REFRESH_AHEAD_MS = 5 * 60 * 1000;

/** JWT 의 exp(초) → ms. 읽지 못하면 null */
function tokenExpiresAt(token: string | null): number | null {
  if (!token) return null;
  try {
    const payload = token.split(".")[1];
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const exp = (JSON.parse(json) as { exp?: number }).exp;
    return typeof exp === "number" ? exp * 1000 : null;
  } catch {
    return null;
  }
}

/**
 * 탭으로 돌아왔을 때 액세스 토큰이 곧 끝나면(또는 이미 끝났으면) 미리 갱신한다
 * (10-07 Q2). 첫 버튼을 누르는 순간 401 → 갱신 → 재요청을 거치지 않게 하고,
 * 갱신이 실패하면 그 자리에서 이유를 보여 준다.
 */
function refreshIfExpiringSoon() {
  const { accessToken } = useAuthStore.getState();
  const expiresAt = tokenExpiresAt(accessToken);
  if (!expiresAt) return;
  if (expiresAt - Date.now() < REFRESH_AHEAD_MS) void refreshOnce();
}

const LISTENER_FLAG = "__mesAuthRefreshListener";
if (
  typeof window !== "undefined" &&
  !(window as unknown as Record<string, unknown>)[LISTENER_FLAG]
) {
  (window as unknown as Record<string, unknown>)[LISTENER_FLAG] = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refreshIfExpiringSoon();
  });
  window.addEventListener("focus", refreshIfExpiringSoon);
}

/** 서버 오류 알림은 하나만 — 여러 조회가 한꺼번에 실패해도 겹쳐 쌓이지 않는다 */
const SERVER_ERROR_TOAST_ID = "api-server-error";

/**
 * 조회(GET)가 5xx 로 실패하면 알린다. 조회 실패는 화면이 따로 알리지 않아
 * 목록이 그냥 "데이터가 없습니다" 로 보였고, 사용자는 데이터가 없는 것인지
 * 화면이 고장 난 것인지 알 수 없었다 (2026-10-07 — 개발요청등록 목록 500).
 * 저장·삭제 실패는 화면마다 이미 알림을 띄우므로(extractApiErrorMessage 가
 * `서버 오류(500):` 를 붙인다) 여기서는 조회만 다룬다.
 */
function notifyServerError(error: AxiosError) {
  const status = error.response?.status;
  const method = (error.config?.method ?? "get").toLowerCase();
  if (!status || status < 500 || method !== "get") return;
  const path = (error.config?.url ?? "").split("?")[0];
  toast.error(`서버 오류 (${status})`, {
    id: SERVER_ERROR_TOAST_ID,
    description: `서버가 요청을 처리하지 못했습니다. 화면 문제가 아니니 담당자에게 알려 주세요. — GET ${path}`,
  });
}

/**
 * Barcha API so'rovlari uchun yagona Axios instance.
 * Request: Authorization Bearer (login/refresh dan tashqari).
 * Response: 401 da refresh, muvaffaqiyatsiz bo'lsa /login ga yo'naltirish.
 */
const createApiClient = (): AxiosInstance => {
  const client = axios.create({
    baseURL: API_URL,
    timeout: 30_000,
    headers: {
      "Content-Type": "application/json",
    },
  });

  client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const url = config.url ?? "";
    if (url.includes(AUTH_LOGIN_PATH) || url.includes(AUTH_REFRESH_PATH)) {
      return config;
    }
    const accessToken = useAuthStore.getState().accessToken;
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      notifyServerError(error);
      const originalRequest = error.config;
      if (error.response?.status !== 401 || originalRequest._retry) {
        return Promise.reject(error);
      }
      const url = originalRequest?.url ?? "";
      // 로그인 자체의 401(아이디·비밀번호 오류)은 갱신할 토큰이 없다 —
      // 갱신을 시도하면 "로그인이 만료되었습니다" 가 잘못 뜬다
      if (url.includes(AUTH_LOGIN_PATH)) return Promise.reject(error);
      const { code, message } = readAuthError(error.response?.data);
      if (isSessionEnded(code)) {
        // 갱신하지 않는다. 지금 쓰는 토큰으로 보낸 요청일 때만 로그아웃한다 —
        // 다시 로그인한 뒤 늦게 돌아온 예전 요청이 새 세션을 지우면 안 된다
        const sentWith = String(originalRequest?.headers?.Authorization ?? "");
        const current = useAuthStore.getState().accessToken;
        if (current && sentWith === `Bearer ${current}`) {
          expireSession({ status: 401, code, detail: message });
        }
        return Promise.reject(error);
      }
      if (url.includes(AUTH_REFRESH_PATH)) {
        useAuthStore.getState().clearAuth();
        // window.location.href = "/login";
        return Promise.reject(error);
      }
      const refreshed = await refreshOnce();
      if (!refreshed) return Promise.reject(error);
      originalRequest._retry = true;
      originalRequest.headers.Authorization = `Bearer ${useAuthStore.getState().accessToken}`;
      return client(originalRequest);
    }
  );

  return client;
};

export const apiClient = createApiClient();
