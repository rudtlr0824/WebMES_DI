import { Eye } from "lucide-react";
import "./input.scss";
import type { InputProps } from "./input.types";
import { useState } from "react";
import eyeOffIcon from "@/shared/assets/images/img/eye-off.svg";

export const Input = ({
  label,
  className = "",
  placeholder,
  icon,
  prefixLabel,
  type = "text",
  name,
  autoComplete,
  value,
  onChange,
  errorMessage,
}: Partial<InputProps>) => {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const iconClass = icon ? "icon-input" : "";
  const prefixClass = prefixLabel ? "prefix-input" : "";
  const passwordClass = type === "password" ? "input-password" : "";
  const errorClass = errorMessage ? "error-input" : "";

  return (
    <div className="input-wrapper">
      {label && <span className="input-label">{label}</span>}
      <div className="input-icon-wrapper">
        {prefixLabel && <span className="input-prefix">{prefixLabel}</span>}
        <input
          aria-label={prefixLabel || placeholder}
          className={`custom-input ${className} ${iconClass} ${prefixClass} ${passwordClass} ${errorClass}`}
          type={!isPasswordVisible ? type : "text"}
          placeholder={placeholder}
          name={name}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
        />
        <div className="icon-wrapper">{icon}</div>
        {type === "password" && !isPasswordVisible && (
          <button
            type="button"
            className="eye-button"
            aria-label="비밀번호 표시"
            onClick={() => setIsPasswordVisible(true)}
          >
            <img src={eyeOffIcon} alt="" />
          </button>
        )}

        {isPasswordVisible && (
          <button
            type="button"
            className="eye-button"
            aria-label="비밀번호 숨기기"
            onClick={() => setIsPasswordVisible(false)}
          >
            <Eye size={20} color="#666" />
          </button>
        )}
      </div>
      <span className="input-error">{errorMessage}</span>
    </div>
  );
};
