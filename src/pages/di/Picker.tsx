import SelectBox from "devextreme-react/select-box";
import type { Option } from "./model";

type Props = {
  label: string; options: Option[]; value: string; change: (value: string) => void;
  placeholder?: string; disabled?: boolean;
};

export function Picker({label, options, value, change, placeholder, disabled}: Props) {
  return <SelectBox
    inputAttr={{"aria-label": label}} items={options} value={value || null}
    valueExpr="value" displayExpr="label" searchEnabled searchExpr="label" searchTimeout={100}
    showClearButton disabled={disabled} openOnFieldClick
    dropDownOptions={{minWidth: 430, maxHeight: 340}}
    placeholder={placeholder || "코드 · 명칭 검색"} noDataText="일치하는 항목이 없습니다."
    onValueChanged={e => { if (e.event) change(e.value || ""); }}
  />;
}
