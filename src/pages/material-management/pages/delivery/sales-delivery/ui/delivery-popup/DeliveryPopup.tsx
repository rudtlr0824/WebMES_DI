import { useState } from "react";
import dayjs from "dayjs";
import { DatePicker, FormPopup } from "@/shared";

export type DeliveryPopupProps = {
  open: boolean;
  onClose: () => void;
  /** 문서 2026.08.21: 확인하면 고른 출고일자로 `POST /inaud/igs` 를 부른다 */
  onConfirm: (deliveryDate: string) => Promise<void> | void;
  saving?: boolean;
  /** 디테일에서 고친 값이 있는지 — 문구로만 알려 준다 */
  hasChanges?: boolean;
};

/**
 * VER.3 [1604] 판매출고 팝업 — [1600] 가입고와 같은 형태로 맞춘다
 * (디자이너 2026-07-28: "다른 입고 화면도 참고하여 작업 부탁드립니다").
 * 이 화면은 출고 대상 품목 헤더에 출고일자만 있어 한 줄이다.
 */
export const DeliveryPopup = ({
  open,
  onClose,
  onConfirm,
  saving,
}: DeliveryPopupProps) => {
  const [deliveryDate, setDeliveryDate] = useState(() =>
    dayjs().format("YYYY-MM-DD"),
  );

  return (
    <FormPopup
      open={open}
      title="판매출고"
      confirmText={saving ? "처리 중..." : "판매출고"}
      onConfirm={() => void onConfirm(deliveryDate)}
      onClose={onClose}
      rows={[
        {
          label: "출고일자",
          field: <DatePicker value={deliveryDate} onChange={setDeliveryDate} />,
        },
      ]}
    />
  );
};
