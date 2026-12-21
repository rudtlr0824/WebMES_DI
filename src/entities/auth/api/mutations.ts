import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { useAuthStore } from "../model/store";
import { setStoredLoginHint } from "../model/auth-storage";
import { authApi } from "./auth.service";
import authQueryKeys from "./query-keys";
import type { LoginRequest } from "../model/types";

type LoginMutationVariables = LoginRequest & {
  remember: boolean;
};

export function useLogin() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  return useMutation({
    mutationKey: authQueryKeys.login(),
    mutationFn: ({ remember: _remember, ...payload }: LoginMutationVariables) =>
      authApi.login(payload).then((res) => res.data),
    onSuccess: (data, variables) => {
      setAuth({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        user: data.user,
      }, variables.remember);
      // 자동로그인을 켰으면 다음 로그인 화면을 그대로 다시 채워 준다
      setStoredLoginHint(
        variables.chnlCd,
        variables.usrId,
        variables.usrPwd,
        variables.remember,
      );
      // 로그인 시 메뉴 탭 초기화 ([공통] 디자인 토큰 2026-07-15) —
      // 키는 widgets/sidebar/model/useSidebarTabs.ts 와 동일해야 한다.
      // 즐겨찾기(localStorage)는 사용자 설정이라 유지한다.
      sessionStorage.removeItem("stored-tabs");
      sessionStorage.removeItem("active-tab");
      // 로그인하면 늘 HOME 에서 시작한다 (10-07 재테스트 Q1). 예전에는 세션이
      // 끊겨 로그인 화면으로 왔을 때 보던 화면(state.from)으로 돌려보내서,
      // 다시 로그인하면 마지막 메뉴가 그대로 열렸다
      navigate("/home", { replace: true });
    },
  });
}

export function useLogoutAll() {
  const navigate = useNavigate();
  const clearAuth = useAuthStore((s) => s.clearAuth);

  return useMutation({
    mutationKey: authQueryKeys.logoutAll(),
    mutationFn: () => authApi.logoutAll().then((r) => r.data),
    onSettled: () => {
      clearAuth();
      navigate("/login", { replace: true });
    },
  });
}  

export function useLogout() {
  const navigate = useNavigate();
  const { refreshToken, clearAuth } = useAuthStore();

  return useMutation({
    mutationKey: authQueryKeys.logout(),
    mutationFn: () => {
      if (refreshToken) {
        return authApi.logout({ refreshToken }).then((r) => r.data);
      }
      return Promise.resolve({ rtnCd: "", rtnMsg: "" });
    },
    onSettled: () => {
      clearAuth();
      navigate("/login", { replace: true });
    },
  });
}
