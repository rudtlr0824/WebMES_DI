import { apiClient } from "@/shared/lib";
import type {
  LoginRequest,
  LoginResponse,
  RefreshRequest,
  RefreshResponse,
  LogoutResponse,
} from "../model/types";

export const authApi = {
  login: (body: LoginRequest) =>
    apiClient.post<LoginResponse>("/auth/login", body),

  refresh: (body: RefreshRequest) =>
    apiClient.post<RefreshResponse>("/auth/refresh", body),

  logout: (body: { refreshToken: string }) =>
    apiClient.post<LogoutResponse>("/auth/logout", body),

  logoutAll: () => apiClient.post<LogoutResponse>("/auth/logout-all"),
};
