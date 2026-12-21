import { useEffect, useState } from "react";
import { NumberBox } from "devextreme-react";
import { DatePicker, FormPopup, Select, numberColumn } from "@/shared";

/** 팝업에서 입력하는 값 */
export type InspectionInput = {
  inspectionDate: string;
  inspectionQty: number | null;
  judgement: string;
  /** 검사항목 코드 (Q-011) */
  inspectionItem: string;
};

const EMPTY_INPUT: InspectionInput = {
  inspectionDate: "",
  inspectionQty: null,
  judgement: "",
  inspectionItem: "",
};

export type ShippingInspectionModalProps = {
  open: boolean;
  onClose: () => void;
  /** 열 때 채울 값 (고른 행의 저장된 검사 결과) */
  initialValue?: Partial<InspectionInput>;
  /** 판정 목록 (코드 Y/N) */
  judgementOptions: { label: string; value: string }[];
  /** 검사항목 목록 (공통코드 Q-011) */
  inspectionItemOptions: { label: string; value: string }[];
  onSave: (value: InspectionInput) => void;
  saving?: boolean;
};

/** 검사수량 편집기 — 쉼표 표시 + 음수 막기 */
const QUANTITY_FORMAT = numberColumn("quantity").editorOptions?.format;

/**
 * VER.3 [1701] 출하검사 팝업 (Figma 6220:60029 — 402×266).
 * 시안이 입고·출고 팝업과 같은 모양이라 공통 FormPopup 을 쓴다
 * ([1600] · [1603] · [1604] · [1616] 와 같다). 행 높이는 공통 컴포넌트의 42
 * (09-07 [1603] 6547:67524 기준 — 이 시안은 36).
 * 둘째 줄은 시안대로 `검사항목` 콤보 — 경식님 [Front] 수정사항 확인(26-10-28): 공통코드 Q-011 로
 * 채우고 고른 코드를 저장한다 (2026-10-26 에는 검사항목 칸이 없어 `비고` 를 두었다).
 * 수주 비고를 이 칸에 채워 넣던 것은 뺐다.
 */
export const ShippingInspectionModal = ({
  open,
  onClose,
  initialValue,
  judgementOptions,
  inspectionItemOptions,
  onSave,
  saving = false,
}: ShippingInspectionModalProps) => {
  const [value, setValue] = useState<InspectionInput>(EMPTY_INPUT);
  const update = (patch: Partial<InspectionInput>) =>
    setValue((prev) => ({ ...prev, ...patch }));

  // 열 때마다 고른 행의 값으로 다시 채운다
  useEffect(() => {
    if (open) setValue({ ...EMPTY_INPUT, ...initialValue });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 여는 순간의 값만 쓴다
  }, [open]);

  return (
    <FormPopup
      open={open}
      title="출하검사"
      confirmText="저장"
      confirmDisabled={saving}
      onConfirm={() => onSave(value)}
      onClose={onClose}
      rows={[
        {
          label: "검사일",
          field: (
            <DatePicker
              value={value.inspectionDate}
              onChange={(inspectionDate) => update({ inspectionDate })}
            />
          ),
        },
        {
          label: "검사항목",
          field: (
            <Select
              data={inspectionItemOptions}
              value={value.inspectionItem}
              onChange={(inspectionItem) => update({ inspectionItem })}
            />
          ),
        },
        {
          label: "검사수량",
          field: (
            <NumberBox
              value={value.inspectionQty ?? undefined}
              format={QUANTITY_FORMAT}
              min={0}
              onValueChange={(qty) => update({ inspectionQty: qty ?? null })}
            />
          ),
        },
        {
          label: "판정",
          field: (
            <Select
              data={judgementOptions}
              value={value.judgement}
              onChange={(judgement) => update({ judgement })}
            />
          ),
        },
      ]}
    />
  );
};
