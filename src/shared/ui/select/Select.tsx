import { SelectBox } from "devextreme-react";
import { LoaderCircle } from "lucide-react";
import { ArrowDown16Icon } from "@/shared/assets/images/icons";
import type { CustomSelectProps } from "./types";
import type { CodeOption } from "@/shared/utils/code-options";
import { CodeSelectBox } from "./CodeSelectBox";
import "./select.scss";

/**
 * 옵션이 코드성(코드+코드명)인지 판별한다.
 * toCodeOptions 로 만든 옵션은 code 필드를 가지므로 A안(2컬럼 헤더) 드롭다운으로,
 * 코드가 없는 옵션(전체/제품 필터, Y/N 등)은 기존 SelectBox 로 렌더링한다.
 */
const hasCodeOptions = (
  data: CustomSelectProps["data"],
): data is CodeOption[] =>
  Array.isArray(data) &&
  data.some(
    (o): o is CodeOption =>
      typeof (o as CodeOption).code === "string" &&
      (o as CodeOption).code !== "",
  );

export const Select: React.FC<CustomSelectProps> = ({
  className,
  label,
  name,
  placeholder,
  error,
  errorMessage,
  data,
  value,
  onChange,
  onBlur,
  disabled,
  loading,
  closedDisplay,
  codeWidth,
  columns,
  dropDownWidth,
}) => {
  // A안: 코드성 옵션이면 "코드 / 코드명" 헤더가 있는 2컬럼 드롭다운으로 표시
  const useCodeView = hasCodeOptions(data);
  return (
    <div className="custom__select">
      {label && <span className="custom__select-label">{label}</span>}
      <div>
        <div className="custom__select-wrapper">
          {useCodeView ? (
            <CodeSelectBox
              className={`${error ? "error" : ""} ${className ?? ""}`}
              name={name}
              placeholder={placeholder}
              data={data}
              value={value}
              onChange={onChange}
              onBlur={onBlur}
              disabled={disabled}
              loading={loading}
              closedDisplay={closedDisplay}
              codeWidth={codeWidth}
              columns={columns}
              dropDownWidth={dropDownWidth}
            />
          ) : (
            <>
              <SelectBox
                // `${error && "error"}` 는 error 가 없을 때 문자열 "false" 를,
                // `${className}` 는 안 넘기면 "undefined" 를 클래스로 붙였다
                className={["custom__select-dropdown", error && "error", className]
                  .filter(Boolean)
                  .join(" ")}
                placeholder={loading ? "불러오는 중..." : placeholder}
                name={name}
                displayExpr="label"
                valueExpr="value"
                // 코드가 없는 목록(전체/Y·N, 이름만 있는 거래처 등)도 글자로 찾는다 —
                // 코드성 목록(CodeSelectBox)은 이미 검색칸이 있다 (검수3 #68:
                // "모든 콤보박스에 검색기능"). 글자가 들어간 항목만 남긴다
                searchEnabled
                searchExpr="label"
                searchMode="contains"
                dataSource={data}
                value={value}
                onValueChange={(value) => onChange?.(value)}
                onFocusOut={onBlur}
                disabled={disabled || loading}
              />
              {/* 옵션을 서버에서 받아오는 동안에는 화살표 대신 스피너를 보여준다.
                  (이전에는 표시가 없어 눌러도 반응이 없다가 갑자기 목록이 열렸음) */}
            </>
          )}

          {/* 화살표는 두 갈래 모두에 필요하다.
              select.scss 가 DevExtreme 기본 아이콘(.dx-dropdowneditor-icon::before,
              .dx-button-content)을 꺼 두는데, 이 아이콘은 SelectBox 갈래에만
              그려져 있었다. 그래서 코드성 옵션이 들어오는 순간 — 즉 목록이
              채워지는 순간 — 화살표가 사라졌다. 옵션이 비어 있을 때만 화살표가
              보이는 이상한 상태였다 (2026-09-07 [1603] 출고 팝업의 `창고` 지적,
              시안 6547:67530 에는 Icon/Arrow down 이 있다). */}
          {loading ? (
            <LoaderCircle
              className="custom__select-icon custom__select-icon--spin"
              size={18}
              color="#B4B5B9"
            />
          ) : (
            // VER.3 Component 3 `Icon/Arrow down` 16 (Figma 6010:182519) — 칸 오른쪽 8
            <ArrowDown16Icon className="custom__select-icon" width={16} height={16} />
          )}
        </div>
        {error && errorMessage && (
          <span className="custom__select-error-text">{errorMessage}</span>
        )}
      </div>
    </div>
  );
};
