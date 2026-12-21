import { Popup } from "devextreme-react/popup";
import { Close16Icon } from "@/shared/assets/images/icons";
import { POPUP_MAX_HEIGHT, POPUP_MAX_WIDTH } from "@/shared/config";
import "./image-preview-popup.scss";

export type ImagePreviewPopupProps = {
  open: boolean;
  /** 보여 줄 이미지 (data URL) — 새로 고른 파일이면 저장 전 미리보기 */
  src: string;
  onClose: () => void;
};

/**
 * [1100] `미리보기` 팝업 — 시안 7030:74432 (800×600 · r8).
 * 제목줄 36 · 이미지 칸 #F0F0F0 (둘레 20, 아래는 푸터가 낸다) · 푸터 `확인` 하나.
 * 예전에는 상세 맨 위 사진 카드에 이미지가 바로 보였다 — 카드를 빼고 버튼으로 연다 (유진선 2026-10-13).
 */
export const ImagePreviewPopup = ({ open, src, onClose }: ImagePreviewPopupProps) => (
  <Popup
    visible={open}
    onHiding={onClose}
    showTitle={false}
    hideOnOutsideClick
    width={800}
    height={600}
    // 화면이 작으면 둘레 24 를 남기고 줄어든다 (유진선 2026-10-13 팝업 규칙)
    maxWidth={POPUP_MAX_WIDTH}
    maxHeight={POPUP_MAX_HEIGHT}
    wrapperAttr={{ class: "image-preview-popup__wrapper" }}
  >
    <div className="image-preview-popup">
      <div className="image-preview-popup__header">
        <h4 className="image-preview-popup__title">미리보기</h4>
        <Close16Icon
          className="image-preview-popup__close"
          width={16}
          height={16}
          onClick={onClose}
        />
      </div>
      <div className="image-preview-popup__body">
        <div className="image-preview-popup__image">
          {src ? (
            <img src={src} alt="" />
          ) : (
            <span className="image-preview-popup__placeholder">이미지</span>
          )}
        </div>
      </div>
      <div className="image-preview-popup__footer">
        <button
          type="button"
          className="image-preview-popup__confirm"
          onClick={onClose}
        >
          확인
        </button>
      </div>
    </div>
  </Popup>
);
