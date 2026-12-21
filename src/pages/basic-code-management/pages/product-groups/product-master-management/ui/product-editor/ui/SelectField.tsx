import { Select } from "@/shared";

export type SelectOption = { label: string; value: string };

export type SelectFieldProps = {
  label: string;
  required?: boolean;
  value: string;
  onValueChange: (v: string) => void;
  /** Bo‘sh bo‘lsa dropdownda variant bo‘lmaydi — majburiy maydonlar uchun `data` bering */
  data?: SelectOption[];
  disabled?: boolean;
  /** D-4: field-state--edited / --required-error 클래스 전달용 */
  className?: string;
};

export const SelectField = ({
  label,
  required,
  value,
  onValueChange,
  data = [],
  disabled,
  className = "custom-input__shadow",
}: SelectFieldProps) => (
  <div className="product-editor__select-field">
    <label
      className={
        required
          ? "product-editor__select-label product-editor__select-label--required"
          : "product-editor__select-label"
      }
    >
      {label}
      {required && <span className="required">*</span>}
    </label>
    <Select
      className={"product-editor__shared-select " + className}
      data={data}
      value={value}
      placeholder=""
      disabled={disabled}
      onChange={(v) => onValueChange(String(v ?? ""))}
    />
  </div>
);
