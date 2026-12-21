export type DatePickerProps = Partial<{
  className: string;
  name: string;
  label: string;
  error: boolean;
  errorMessage: string;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  disabled: boolean;
}>;
