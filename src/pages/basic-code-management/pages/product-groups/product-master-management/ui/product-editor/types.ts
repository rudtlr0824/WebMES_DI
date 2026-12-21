export type PopupType =
  | "initial"
  | "no-item-number"
  | "no-item-name"
  | "no-classification"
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
  onDeleteConfirm?: () => void | Promise<void>;
  onCancelConfirmed?: () => void;
};

