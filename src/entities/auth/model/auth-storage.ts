import type { AuthUser } from "./types";

const KEY_ACCESS = "auth_accessToken";
const KEY_REFRESH = "auth_refreshToken";
const KEY_USER = "auth_user";
/**
 * 자동로그인 체크 여부 — 토큰과 달리 항상 localStorage 에 둔다.
 * 토큰 갱신(refresh)은 `remember` 를 모르는 채로 저장하므로,
 * 이 값이 없으면 갱신 한 번에 토큰이 sessionStorage 로 내려가
 * 자동로그인이 풀렸다.
 */
const KEY_REMEMBER = "auth_remember";

/**
 * 자동로그인을 켜고 로그인했을 때 다음 로그인 화면에 다시 채워 줄 값.
 *
 * ⚠️ 비밀번호도 함께 둔다 — 사내 MES 라 매번 다시 입력하지 않게 해 달라는
 * 요청(2026-08-20). localStorage 는 평문이라 이 PC 를 쓰는 사람이나
 * 콘솔을 열 수 있는 사람은 그대로 읽을 수 있다. 공용 PC 에서는
 * 자동로그인을 끄면 아래 값들이 모두 지워진다.
 */
const KEY_LAST_CHNL = "auth_lastChnlCd";
const KEY_LAST_USR = "auth_lastUsrId";
const KEY_LAST_PWD = "auth_lastPwd";

type AuthStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function safeGet(storage: AuthStorage, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(storage: AuthStorage, key: string, value: string): void {
  try {
    storage.setItem(key, value);
  } catch {
    // ignore
  }
}

function safeRemove(storage: AuthStorage, key: string): void {
  try {
    storage.removeItem(key);
  } catch {
    // ignore
  }
}

/** 자동로그인(=토큰을 localStorage 에 유지) 설정 여부 */
export function getStoredRemember(): boolean {
  return safeGet(localStorage, KEY_REMEMBER) === "1";
}

/** 지난번 로그인 값 — 자동로그인을 켰을 때만 남아 있다 */
export function getStoredLoginHint(): {
  chnlCd: string;
  usrId: string;
  usrPwd: string;
} {
  return {
    chnlCd: safeGet(localStorage, KEY_LAST_CHNL) ?? "",
    usrId: safeGet(localStorage, KEY_LAST_USR) ?? "",
    usrPwd: safeGet(localStorage, KEY_LAST_PWD) ?? "",
  };
}

/** 로그인 성공 시 호출 — 자동로그인을 끄면 남아 있던 값도 지운다 */
export function setStoredLoginHint(
  chnlCd: string,
  usrId: string,
  usrPwd: string,
  remember: boolean,
): void {
  if (!remember) {
    safeRemove(localStorage, KEY_LAST_CHNL);
    safeRemove(localStorage, KEY_LAST_USR);
    safeRemove(localStorage, KEY_LAST_PWD);
    return;
  }
  safeSet(localStorage, KEY_LAST_CHNL, chnlCd);
  safeSet(localStorage, KEY_LAST_USR, usrId);
  safeSet(localStorage, KEY_LAST_PWD, usrPwd);
}

export function getStoredAuth(): {
  accessToken: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
} {
  const storage = safeGet(localStorage, KEY_ACCESS)
    ? localStorage
    : sessionStorage;
  const accessToken = safeGet(storage, KEY_ACCESS);
  const refreshToken = safeGet(storage, KEY_REFRESH);
  const userRaw = safeGet(storage, KEY_USER);
  let user: AuthUser | null = null;
  if (userRaw) {
    try {
      const parsed = JSON.parse(userRaw) as AuthUser;
      if (parsed?.usrId != null) user = parsed;
    } catch {
      // ignore
    }
  }
  return { accessToken, refreshToken, user };
}

/**
 * `remember` 를 넘기지 않으면(예: 토큰 갱신) 이전에 저장된
 * 자동로그인 설정을 그대로 따른다 — 갱신이 설정을 덮어쓰지 않게.
 */
export function setStoredAuth(payload: {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}, remember?: boolean): void {
  const keep = remember ?? getStoredRemember();
  if (remember !== undefined) {
    if (remember) safeSet(localStorage, KEY_REMEMBER, "1");
    else safeRemove(localStorage, KEY_REMEMBER);
  }
  const storage = keep ? localStorage : sessionStorage;
  const otherStorage = keep ? sessionStorage : localStorage;
  safeRemove(otherStorage, KEY_ACCESS);
  safeRemove(otherStorage, KEY_REFRESH);
  safeRemove(otherStorage, KEY_USER);
  safeSet(storage, KEY_ACCESS, payload.accessToken);
  safeSet(storage, KEY_REFRESH, payload.refreshToken);
  safeSet(storage, KEY_USER, JSON.stringify(payload.user));
}

/**
 * 토큰/사용자만 지운다. `auth_remember` 는 체크박스 기본값(사용자 설정)이라
 * 남겨둔다 — 토큰이 없으면 자동로그인은 어차피 일어나지 않는다.
 */
export function clearStoredAuth(): void {
  [localStorage, sessionStorage].forEach((storage) => {
    safeRemove(storage, KEY_ACCESS);
    safeRemove(storage, KEY_REFRESH);
    safeRemove(storage, KEY_USER);
  });
}
