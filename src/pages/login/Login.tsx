import "./login.scss";
import { LoginForm } from "@/features/login-form/ui/LoginForm";
import { useAuthStore } from "@/entities/auth";
import { Navigate } from "react-router";
import jSmartSolutionLogo from "@/shared/assets/images/img/j-smart-solution-logo.png";

export const Login = () => {
  const accessToken = useAuthStore((s) => s.accessToken);
  // 로그인하면 늘 HOME 에서 시작한다 (10-07 재테스트 Q1). 예전에는 로그인
  // 화면으로 오기 직전에 보던 화면(state.from)으로 돌려보내서, 로그아웃 뒤
  // 다시 로그인해도 마지막 메뉴가 열렸다 — useLogin 의 이동보다 이쪽이 먼저 탔다
  if (accessToken) return <Navigate to="/home" replace />;

  return (
    <div className="login">
      <div className="login__form-wrapper">
        <div className="login__header-wrapper">
          <img
            className="login__logo"
            src={jSmartSolutionLogo}
            alt="J Smart Solution"
          />
          <p className="login__text">로그인</p>
        </div>
        <LoginForm />
      </div>
      <p className="login__copyright">ⓒ jsmartsolution</p>
    </div>
  );
};
