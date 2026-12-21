import type { SwitchButtonProps } from "./types";
import "./styles.scss";

export const SwitchButton: React.FC<SwitchButtonProps> = ({
  value,
  onChange,
  name,
  switchedOnText = "사용",
  switchedOffText = "미사용",
}) => {
  const checked = Boolean(value);

  return (
    <button
      type="button"
      className="custom-switch-button"
      name={name}
      role="switch"
      translate="no"
      aria-checked={checked}
      onClick={() => onChange?.(!checked)}
    >
      <span className="custom-switch-button__track">
        <span className="custom-switch-button__label custom-switch-button__label--on">
          {switchedOnText}
        </span>
        <span className="custom-switch-button__label custom-switch-button__label--off">
          {switchedOffText}
        </span>
        <span className="custom-switch-button__thumb" />
      </span>
    </button>
  );
};
