import { useAuthStore } from "@/entities/auth";
import type { BaseProps } from "@/shared/types/base-props";
import { Navigate } from "react-router";

export const ProtectedRoutes = ({ children }: BaseProps) => {
  const { accessToken } = useAuthStore();

  // 로그인 뒤에는 늘 HOME 으로 가므로(10-07 Q1) 보던 화면을 넘기지 않는다
  if (!accessToken) return <Navigate to="/login" replace />;
  return children;
};
