import { ConfirmPopup } from "@/shared";
import type { EquipmentCodePopupType } from "../model/types";

type Props = {
  type: EquipmentCodePopupType;
  changeType: (type: EquipmentCodePopupType) => void;
  onDelete?: () => void | Promise<void>;
  /** `error` popup matni (validatsiya / 백엔드 오류) */
  message?: string;
};

export const EquipmentCodePopupInitializer: React.FC<Props> = ({
  type,
  changeType,
  onDelete,
  message,
}) => {
  const closePopup = () => changeType("initial");

  return (
    <>
      {/* 1️⃣ Delete confirm */}
      {type === "delete-ask" && (
        <ConfirmPopup
          isOpen
          text="코드를 삭제하시겠습니까?"
          btnCount="double"
          cancelText="취소"
          okText="확인"
          onCancel={closePopup}
          onConfirm={() => {
            // 삭제 결과(완료/오류) 팝업은 onDelete(handleDelete)에서 설정
            void onDelete?.();
          }}
        />
      )}

      {/* 2️⃣ Delete done */}
      {type === "delete-done" && (
        <ConfirmPopup
          isOpen
          text="코드가 삭제되었습니다."
          btnCount="single"
          okText="확인"
          onConfirm={closePopup}
          onCancel={closePopup}
        />
      )}

      {/* 3️⃣ Save done */}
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

      {/* 4️⃣ Error / validation */}
      {type === "error" && (
        <ConfirmPopup
          isOpen
          text={message || "오류가 발생했습니다."}
          btnCount="single"
          okText="확인"
          onConfirm={closePopup}
          onCancel={closePopup}
        />
      )}
    </>
  );
};
