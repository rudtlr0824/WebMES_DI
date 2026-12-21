export type InputProps = Partial<{
  label: string;
  type: string;
  placeholder: string;
  name: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  /** 예: 조회단 검색칸에서 Enter 로 `검색` 하기 */
  onKeyDown: React.KeyboardEventHandler<HTMLInputElement>;
  required: boolean;
  error: boolean;
  errorMessage: string;
  disabled: boolean;
  readOnly: boolean;
  maxLength: number;
  classNames: {
    wrapper: string;
    input: string;
    label: string;
  };
  className?: string;
}>;
