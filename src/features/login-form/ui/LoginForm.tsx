import "./loginForm.scss";
import { useState, type FormEvent } from "react";
import { Input } from "@/features/login-form/ui/input/Input";
import { useLogin } from "@/entities/auth/api";
import { getStoredLoginHint, getStoredRemember } from "@/entities/auth";

/**
 * 개발 서버에서만 쓰는 초기값 — `.env` 의 VITE_DEV_LOGIN_* 를 읽는다.
 * `.env` 는 커밋되지 않으므로 비밀번호가 저장소에 들어가지 않고,
 * 배포 빌드에서는 대일전자 회사코드만 기본으로 표시한다.
 */
const devLogin = {
  companyCode: import.meta.env.DEV
    ? (import.meta.env.VITE_DEV_LOGIN_CHNL_CD ?? "")
    : "",
  id: import.meta.env.DEV ? (import.meta.env.VITE_DEV_LOGIN_USR_ID ?? "") : "",
  password: import.meta.env.DEV
    ? (import.meta.env.VITE_DEV_LOGIN_PWD ?? "")
    : "",
};

export const LoginForm = () => {
  const [isFormSubmitted, setIsFormSubmitted] = useState(false);
  // 지난번 로그인 값(자동로그인을 켰을 때만 남는다) → 없으면 개발용 .env 기본값
  const saved = getStoredLoginHint();
  const companyCode = devLogin.companyCode || "C260701-DI";
  // 다른 회사로 저장된 계정과 비밀번호는 새 회사 로그인에 사용하지 않는다.
  const hint = saved.chnlCd === companyCode ? saved : undefined;
  const [values, setValues] = useState({
    companyCode,
    id: hint?.usrId || devLogin.id,
    password: hint?.usrPwd || devLogin.password,
    // 지난번에 자동로그인을 켰다면 체크 상태를 그대로 보여준다.
    autoLogin: getStoredRemember(),
  });

  const login = useLogin();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setIsFormSubmitted(true);
    if (!values.companyCode || !values.id || !values.password) return;
    login.mutate({
      chnlCd: values.companyCode,
      usrId: values.id,
      usrPwd: values.password,
      remember: values.autoLogin,
    });
  };

  return (
    <form className="login__form" onSubmit={handleSubmit}>
      <div className="login__inputs-wrapper">
        <Input
          prefixLabel="회사코드"
          placeholder=""
          errorMessage={
            isFormSubmitted && !values.companyCode
              ? "회사코드를 입력해 주세요."
              : ""
          }
          name="companyCode"
          autoComplete="organization"
          value={values.companyCode}
          onChange={(value) =>
            setValues((v) => ({ ...v, companyCode: value }))
          }
        />
        <Input
          placeholder="아이디"
          errorMessage={
            isFormSubmitted && !values.id ? "아이디를 입력해 주세요." : ""
          }
          name="username"
          autoComplete="username"
          value={values.id}
          onChange={(value) => setValues((v) => ({ ...v, id: value }))}
        />
        <Input
          placeholder="비밀번호"
          type="password"
          errorMessage={
            isFormSubmitted && !values.password
              ? "비밀번호를 입력해주세요."
              : ""
          }
          name="password"
          autoComplete="current-password"
          value={values.password}
          onChange={(value) => setValues((v) => ({ ...v, password: value }))}
        />
      </div>
      <label className="login__auto-login">
        <input
          type="checkbox"
          checked={values.autoLogin}
          onChange={(event) =>
            setValues((v) => ({ ...v, autoLogin: event.target.checked }))
          }
        />
        <span>자동 로그인</span>
      </label>
      <button
        type="submit"
        className={`login__button ${login.isPending ? "disabled" : ""}`}
        disabled={login.isPending}
      >
        {login.isPending ? "로그인 중..." : "Login"}
      </button>
    </form>
  );
};
