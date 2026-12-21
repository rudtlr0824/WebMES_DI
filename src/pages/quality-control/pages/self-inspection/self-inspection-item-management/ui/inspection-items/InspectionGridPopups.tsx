import { ConfirmPopup } from "@/shared";
import type { SelfInspectionPopupType } from "../../model/types";

type Props = {
  type: SelfInspectionPopupType;
  changeType: (type: SelfInspectionPopupType) => void;
  onDelete?: () => void | Promise<void>;
  message?: string;
};

export const InspectionGridPopups: React.FC<Props> = ({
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
          text="선택한 행을 삭제하시겠습니까?"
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
          text={message || "[측정항목명]을 입력해주세요."}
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
