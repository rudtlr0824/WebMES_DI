import { create } from "zustand";
import type { AuthStore } from "./types";
import { getStoredAuth, setStoredAuth, clearStoredAuth } from "./auth-storage";

const initial = getStoredAuth();

/**
 * 열려 있던 메뉴 탭 — 키는 widgets/sidebar/model/useSidebarTabs.ts 와 같다.
 * 로그아웃(버튼이든 세션 만료든)하면 지운다: 다시 로그인하면 HOME 만 열린
 * 상태로 시작해야 한다 (10-07 재테스트 Q1). F5 는 인증을 지우지 않으므로
 * 탭이 그대로 남아 보던 화면으로 돌아온다. 즐겨찾기(localStorage)는 유지
 */
const clearMenuTabs = () => {
  sessionStorage.removeItem("stored-tabs");
  sessionStorage.removeItem("active-tab");
};

export const useAuthStore = create<AuthStore>((set) => ({
  accessToken: initial.accessToken,
  refreshToken: initial.refreshToken,
  user: initial.user,
  token: initial.accessToken,
  // remember 를 넘기지 않으면(토큰 갱신) 저장된 자동로그인 설정을 유지한다.
  setAuth: (payload, remember) => {
    setStoredAuth(payload, remember);
    set({
      accessToken: payload.accessToken,
      refreshToken: payload.refreshToken,
      user: payload.user,
      token: payload.accessToken,
    });
  },
  clearAuth: () => {
    clearStoredAuth();
    clearMenuTabs();
    set({
      accessToken: null,
      refreshToken: null,
      user: null,
      token: null,
    });
  },
  setToken: (token) => set({ token, accessToken: token ?? null }),
}));
