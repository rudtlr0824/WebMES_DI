import { DateBox } from "devextreme-react";
import { Calendar16Icon } from "@/shared/assets/images/icons";
import dayjs from "dayjs";
import type { DatePickerProps } from "./types";
import "./datepicker.scss";

export const DatePicker: React.FC<DatePickerProps> = ({
  className,
  label,
  error,
  errorMessage,
  value,
  onChange,
  onBlur,
  disabled,
}) => {
  const dateValue = value ? dayjs(value).toDate() : null;

  return (
    <div className={`app-datepicker ${disabled ? "app-datepicker--disabled" : ""}`}>
      {label && <span className="app-datepicker__label">{label}</span>}
      <div>
        <div className="app-datepicker__wrapper">
          <DateBox
            value={dateValue}
            type="date"
            openOnFieldClick
            disabled={disabled}
            displayFormat="yyyy-MM-dd"
            // 날짜 칸에 임의 텍스트가 입력되던 문제 — DATE 형식 숫자만 허용
            // ([공통] 디자인 토큰 2026-07-15 조회일자 항목)
            useMaskBehavior
            className={`app-datepicker__box ${error ? "error" : ""} ${className}`}
            onValueChanged={(e) => {
              onChange?.(e.value ? dayjs(e.value).format("YYYY-MM-DD") : "");
            }}
            onFocusOut={() => onBlur?.()}
          />

          {/* VER.3 Component 3 Date `Icon/Calendar` 16 (Figma 4777:98348) — 칸 오른쪽 8 */}
          <Calendar16Icon className="app-datepicker__icon" width={16} height={16} />
        </div>

        {error && errorMessage && (
          <span className="app-datepicker__error-text">{errorMessage}</span>
        )}
      </div>
    </div>
  );
};
