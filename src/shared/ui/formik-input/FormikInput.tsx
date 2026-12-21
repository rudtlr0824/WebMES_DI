import { useField } from "formik";
import { Input } from "../input";
import type { FormikInputProps } from "./types";

export const FormikInput: React.FC<FormikInputProps> = ({
  name,
  label,
  required,
  placeholder,
  type,
  showError = false,
  className,
  disabled,
}) => {
  const [field, meta] = useField(name);
  return (
    <Input
      className={className}
      {...field}
      required={required}
      type={type}
      label={label}
      error={showError && Boolean(meta.touched && meta.error)}
      errorMessage={meta.error}
      placeholder={placeholder}
      disabled={disabled}
    />
  );
};
