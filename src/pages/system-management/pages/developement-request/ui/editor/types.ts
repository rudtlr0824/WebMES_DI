export type PopupType =
  | "initial"
  | "no-title"
  | "no-content"
  | "cancel-warn"
  | "cancel-confirm"
  | "delete-warn"
  | "delete-confirm"
  | "edit-warn"
  | "edit-confirm"
  | "confirm";

export type PopupInitializerProps = {
  type: PopupType;
  changeType: (type: PopupInitializerProps["type"]) => void;
  resetFields: () => void;
};
