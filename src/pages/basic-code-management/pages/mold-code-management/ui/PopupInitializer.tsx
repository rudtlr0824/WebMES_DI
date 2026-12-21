import { ConfirmPopup } from "@/shared";
import type { MoldCodePopupType } from "../model/types";

type Props = {
  type: MoldCodePopupType;
  changeType: (type: MoldCodePopupType) => void;
  onDelete?: () => void | Promise<void>;
  /** Single-button modal message (for required/errors/etc.) */
  message?: string;
};

export const MoldCodePopupInitializer: React.FC<Props> = ({
  type,
  changeType,
  onDelete,
  message,
}) => {
  const closePopup = () => changeType("initial");

  return (
    <>
      {type === "delete-ask" && (
        <ConfirmPopup
          isOpen
          text="금형을 삭제하시겠습니까?"
          btnCount="double"
          cancelText="취소"
          okText="확인"
          onCancel={closePopup}
          onConfirm={async () => {
            try {
              await onDelete?.();
              changeType("delete-done");
            } catch {
              closePopup();
            }
          }}
        />
      )}

      {type === "delete-done" && (
        <ConfirmPopup
          isOpen
          text="삭제되었습니다."
          btnCount="single"
          okText="확인"
          onConfirm={closePopup}
          onCancel={closePopup}
        />
      )}

      {type === "save-done" && (
        <ConfirmPopup
          isOpen
          text="저장되었습니다."
          btnCount="single"
          okText="확인"
          onConfirm={closePopup}
          onCancel={closePopup}
        />
      )}

      {type === "save-required" && (
        <ConfirmPopup
          isOpen
          text={message || "금형번호를 입력해주세요."}
          btnCount="single"
          okText="확인"
          onConfirm={closePopup}
          onCancel={closePopup}
        />
      )}

      {type === "message" && (
        <ConfirmPopup
          isOpen
          text={message || ""}
          btnCount="single"
          okText="확인"
          onConfirm={closePopup}
          onCancel={closePopup}
        />
      )}
    </>
  );
};
