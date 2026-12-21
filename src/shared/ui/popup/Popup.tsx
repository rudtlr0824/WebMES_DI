import { Popup } from "devextreme-react/popup";
import { type PopupProps } from "./types";
import { Button } from "../button";
import "./popup.scss";

export const ConfirmPopup: React.FC<Partial<PopupProps>> = ({
  isOpen,
  onCancel,
  btnCount = "single",
  text,
  okText = "삭제",
  cancelText = "취소",
  onConfirm,
  icon,
  confirmDisabled = false,
  cancelDisabled = false,
}) => {
  const isActionLocked = confirmDisabled || cancelDisabled;

  return (
    <Popup
      className="custom-popup"
      id="popup"
      visible={isOpen}
      width={300}
      wrapperAttr={{ class: "custom-popup-wrapper" }}
      hideOnOutsideClick={!isActionLocked}
      onHiding={() => {
        if (!isActionLocked) onCancel?.();
      }}
      height={"auto"}
      showTitle={true}
      contentRender={() => (
        <div className="popup__content">
          {icon && icon}
          <p className="popup__text">{text}</p>
          {btnCount === "single" ? (
            <Button
              className="popup__single-btn"
              variant="primary"
              onClick={onConfirm}
              disabled={confirmDisabled}
            >
              {okText}
            </Button>
          ) : (
            <div className="popup__btns-wrapper">
              <Button
                className="popup__double-btn"
                onClick={onCancel}
                disabled={cancelDisabled}
              >
                {cancelText}
              </Button>
              <Button
                className="popup__double-btn"
                onClick={onConfirm}
                variant="primary"
                disabled={confirmDisabled}
              >
                {okText}
              </Button>
            </div>
          )}
        </div>
      )}
    />
  );
};
