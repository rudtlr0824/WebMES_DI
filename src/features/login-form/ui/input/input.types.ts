export type InputProps = {
  className: string;
  name: string;
  /** 브라우저 자동완성 힌트 — 비밀번호 관리자가 이 값으로 칸을 알아본다 */
  autoComplete: string;
  label: string;
  type: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  icon: React.ReactNode;
  prefixLabel: string;
  errorMessage: string;
};
