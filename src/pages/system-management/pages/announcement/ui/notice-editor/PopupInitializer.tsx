import { AlertIcon } from "@/shared/assets/images";
import type { PopupInitializerProps } from "./types";
import { ConfirmPopup } from "@/shared";

export const PopupInitializer: React.FC<PopupInitializerProps> = ({
  type,
  changeType,
  resetFields,
  onDeleteConfirm,
}) => {
  const handleCancel = () => {
    changeType("initial");
  };
  return (
    <>
      {type === "confirm" && (
        <ConfirmPopup
          isOpen={type === "confirm"}
          text="저장되었습니다."
          btnCount="single"
          onCancel={handleCancel}
          onConfirm={handleCancel}
          okText="확인"
        />
      )}
      {type === "delete-warn" && (
        <ConfirmPopup
          isOpen={type === "delete-warn"}
          text="삭제된 게시글은 복구할 수 없습니다. 삭제하시겠습니까?"
          btnCount="double"
          cancelText="취소"
          okText="삭제"
          onCancel={handleCancel}
          onConfirm={() => {
            // 실제 삭제는 화면이 맡는다 — 넘기지 않았으면 팝업만 닫는다
            if (!onDeleteConfirm) return handleCancel();
            changeType("initial");
            onDeleteConfirm();
          }}
          icon={
            <div className="popup__icon-wrapper">
              <AlertIcon />
            </div>
          }
        />
      )}
      {type === "delete-confirm" && (
        <ConfirmPopup
          isOpen={type === "delete-confirm"}
          text="삭제되었습니다."
          btnCount="single"
          onCancel={handleCancel}
          onConfirm={handleCancel}
          okText="확인"
        />
      )}
      {type === "edit-warn" && (
        <ConfirmPopup
          isOpen={type === "edit-warn"}
          text="변경된 내용을 저장하시겠습니까?"
          btnCount="double"
          cancelText="취소"
          okText="저장"
          onCancel={handleCancel}
          onConfirm={handleCancel}
        />
      )}
      {type === "edit-confirm" && (
        <ConfirmPopup
          isOpen={type === "edit-confirm"}
          text="저장되었습니다."
          btnCount="single"
          onCancel={handleCancel}
          onConfirm={handleCancel}
          okText="확인"
        />
      )}
      {type === "cancel-warn" && (
        <ConfirmPopup
          isOpen={type === "cancel-warn"}
          text="작성 중인 내용이 저장되지 않습니다. 계속하시겠습니까?"
          btnCount="double"
          cancelText="취소"
          okText="확인"
          onCancel={handleCancel}
          onConfirm={() => {
            changeType("cancel-confirm");
            resetFields();
          }}
        />
      )}
      {type === "cancel-confirm" && (
        <ConfirmPopup
          isOpen={type === "cancel-confirm"}
          text="작성 중인 내용이 취소되었습니다."
          btnCount="single"
          onCancel={handleCancel}
          onConfirm={handleCancel}
          okText="확인"
        />
      )}
      {type === "no-title" && (
        <ConfirmPopup
          isOpen={type === "no-title"}
          text="제목을 입력해주세요."
          btnCount="single"
          onCancel={handleCancel}
          onConfirm={handleCancel}
          okText="확인"
        />
      )}
      {type === "no-content" && (
        <ConfirmPopup
          isOpen={type === "no-content"}
          text="내용을 입력해주세요."
          btnCount="single"
          onCancel={handleCancel}
          onConfirm={handleCancel}
          okText="확인"
        />
      )}
    </>
  );
};
