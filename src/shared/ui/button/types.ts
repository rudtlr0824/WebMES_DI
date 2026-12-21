export type ButtonProps = Partial<{
  children: React.ReactNode;
  variant: "primary" | "secondary";
  width: number;
  height: number;
  onClick: () => void;
  className: string;
  disabled: boolean;
  type: string;
}>;
