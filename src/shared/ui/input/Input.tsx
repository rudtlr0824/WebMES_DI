import type { InputProps } from "./types";
import "./input.scss";

export const Input: React.FC<InputProps> = ({
  classNames,
  className,
  label,
  value,
  onChange,
  required,
  type,
  placeholder,
  name,
  error,
  errorMessage,
  disabled,
  readOnly,
  ...props
}) => {
  const disabledClass = disabled ? "input-disabled" : "";
  const errorClass = error ? "error-input" : "";
  return (
    <div className={`customer-input__wrapper ${classNames?.wrapper}`}>
      <span className={`custom-input__label ${classNames?.label}`}>
        <span>{label}</span>
        {required && <span className="required">*</span>}
      </span>
      <div>
        <input
          className={`custom-input ${classNames?.input} ${className} ${error && errorClass} ${disabled && disabledClass}`}
          type={type}
          name={name}
          value={value ?? ""}
          placeholder={placeholder}
          onChange={onChange}
          disabled={disabled}
          readOnly={readOnly}
          {...props}
        />
        {error && <span className="custom-input__error">{errorMessage}</span>}
      </div>
    </div>
  );
};
