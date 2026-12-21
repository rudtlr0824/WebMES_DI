export type PopupProps = {
  isOpen: boolean;
  icon: React.ReactNode;
  text: string;
  okText: string;
  cancelText: string;
  onCancel: () => void;
  onConfirm: () => void;
  btnCount: "single" | "double";
  confirmDisabled: boolean;
  cancelDisabled: boolean;
};
