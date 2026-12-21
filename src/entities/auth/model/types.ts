export type AuthUser = {
  usrId: string;
  usrN1stNm: string;
  usrLstNm?: string;
  usrNm?: string;
};

export type LoginRequest = {
  chnlCd: string;
  usrId: string;
  usrPwd: string;
};

export type LoginResponse = {
  rtnCd: string;
  rtnMsg: string;
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
};

export type RefreshRequest = {
  refreshToken: string;
};

export type RefreshResponse = {
  rtnCd: string;
  rtnMsg: string;
  accessToken: string;
  refreshToken: string;
};

export type LogoutResponse = {
  rtnCd: string;
  rtnMsg: string;
};

export type AuthStore = {
  accessToken: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
  /** @deprecated use accessToken */
  token: string | null;
  setAuth: (
    payload: {
      accessToken: string;
      refreshToken: string;
      user: AuthUser;
    },
    remember?: boolean,
  ) => void;
  clearAuth: () => void;
  /** @deprecated use setAuth */
  setToken: (payload: string | null) => void;
};
