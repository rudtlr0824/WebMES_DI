import { type ButtonProps } from "./types";
import "./button.scss";

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = "secondary",
  className,
  onClick,
  width,
  disabled,
  type,
}) => {
  return (
    <button
      className={`custom-button custom-button-${variant} ${className} ${disabled ? "disabled" : ""}`}
      style={{ width }}
      onClick={onClick}
      disabled={disabled}
      type={type as any}
    >
      {children}
    </button>
  );
};
