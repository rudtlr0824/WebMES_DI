import { Popup } from "devextreme-react/popup";
import type { ReactNode } from "react";
import { POPUP_MAX_HEIGHT, POPUP_MAX_WIDTH } from "@/shared/config";
import { Button } from "../button";
import "./form-popup.scss";

export type FormPopupRow = {
  label: string;
  field: ReactNode;
};

export type FormPopupProps = {
  open: boolean;
  title: string;
  rows: FormPopupRow[];
  /** 확인 버튼 문구 — 화면마다 다르다 (예: 저장, 입고) */
  confirmText: string;
  onConfirm: () => void;
  onClose: () => void;
  cancelText?: string;
  /** 등록이 도는 동안이나 입력이 덜 찼을 때 확인을 잠근다 */
  confirmDisabled?: boolean;
};

/**
 * VER.3 공통 입력 팝업 — 라벨/입력 두 칸짜리 표에 확인·취소가 붙는 형태.
 * 시안 기준 402 폭, 8px 여백 안의 386 표, 라벨 120 / 입력 266, 행 36,
 * 하단 버튼 127×36 ([1701] 출하검사 6220:60029, [1600] 입고 6227:67970).
 * 입고 화면들이 같은 모양을 여러 번 쓰므로 공용으로 둔다.
 */
export const FormPopup = ({
  open,
  title,
  rows,
  confirmText,
  onConfirm,
  onClose,
  cancelText = "취소",
  confirmDisabled = false,
}: FormPopupProps) => {
  return (
    <Popup
      className="form-popup"
      /* DevExtreme 는 className 을 실제로 그려지는 오버레이가 아니라 자리표시자
         엘리먼트에 붙인다 — 제목줄(.dx-popup-title)은 그 바깥에 있어 닿지 않는다.
         래퍼에 클래스를 하나 더 줘서 제목줄을 잡는다 (CodeSelectBox 도 같은 방식) */
      wrapperAttr={{ class: "form-popup__wrapper" }}
      visible={open}
      width={402}
      height="auto"
      /* 화면보다 길어지면 둘레 24 를 남기고 안에서 스크롤 (유진선 2026-10-13) */
      maxWidth={POPUP_MAX_WIDTH}
      maxHeight={POPUP_MAX_HEIGHT}
      showTitle
      title={title}
      onHiding={onClose}
    >
      <div className="form-popup__table">
        {rows.map((row) => (
          <div className="form-popup__row" key={row.label}>
            <span className="form-popup__label">{row.label}</span>
            <div className="form-popup__field">{row.field}</div>
          </div>
        ))}
      </div>

      <div className="form-popup__footer">
        <Button variant="primary" onClick={onConfirm} disabled={confirmDisabled}>
          {confirmText}
        </Button>
        <Button onClick={onClose}>{cancelText}</Button>
      </div>
    </Popup>
  );
};
