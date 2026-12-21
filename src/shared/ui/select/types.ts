import type { CodeSelectColumn } from "./CodeSelectBox";

export type CustomSelectProps = Partial<{
  className: string;
  label: string;
  name: string;
  error: boolean;
  errorMessage: string;
  placeholder: string;
  data: { label: string; value: string }[];
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  disabled?: boolean;
  /** 비동기 옵션을 불러오는 중 — 스피너를 표시하고 입력을 잠근다 */
  loading?: boolean;
  /**
   * 코드성 옵션일 때 닫힌 입력창 표기 — 기본은 코드명.
   * 코드명이 겹쳐 구분이 안 되는 목록(예: 작업지시)에서는 "code" 로 쓴다.
   */
  closedDisplay?: "name" | "code";
  /** 코드성 옵션일 때 `코드` 컬럼 폭 — 기본 120 */
  codeWidth?: number;
  /** 코드성 옵션일 때 목록 컬럼을 바꿔 그린다 ({@link CodeSelectColumn}) */
  columns?: CodeSelectColumn[];
  /** 코드성 옵션일 때 목록 폭 — 컬럼이 많은 목록에서만 */
  dropDownWidth?: number;
}>;
