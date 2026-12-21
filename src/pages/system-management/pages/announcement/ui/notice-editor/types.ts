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
  /** 삭제 확인 팝업에서 `삭제` 를 눌렀을 때 — 넘기지 않으면 팝업만 닫힌다 */
  onDeleteConfirm?: () => void;
};
