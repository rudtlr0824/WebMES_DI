const authQueryKeys = {
  login: () => ["auth", "login"] as const,
  logout: () => ["auth", "logout"] as const,
  logoutAll: () => ["auth", "logoutAll"] as const,
  refresh: () => ["auth", "refresh"] as const,
};

export default authQueryKeys;