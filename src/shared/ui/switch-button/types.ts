export type SwitchButtonProps = Partial<{
  name: string;
  value: boolean;
  onChange: (value: boolean) => void;
  switchedOnText: string;
  switchedOffText: string;
}>;
