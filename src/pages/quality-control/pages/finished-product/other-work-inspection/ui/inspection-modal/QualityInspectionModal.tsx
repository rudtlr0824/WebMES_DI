import { useEffect, useState } from "react";
import { NumberBox, TextBox } from "devextreme-react";
import { DatePicker, FormPopup, Select, numberColumn } from "@/shared";
import { JUDGEMENT_OPTIONS } from "../../model/map";

/** 팝업에서 입력하는 값 */
export type QualityInspectionInput = {
  inspectionDate: string;
  goodQty: number | null;
  defectiveQty: number | null;
  /** 판정 코드 Y / N */
  judgement: string;
  remark: string;
};

const EMPTY_INPUT: QualityInspectionInput = {
  inspectionDate: "",
  goodQty: null,
  defectiveQty: null,
  judgement: "",
  remark: "",
};

/** 수량 편집기 — 쉼표 표시 + 음수 막기 */
const QUANTITY_FORMAT = numberColumn("quantity").editorOptions?.format;

type QualityInspectionModalProps = {
  open: boolean;
  onClose: () => void;
  /** 열 때 채울 값 (고른 행의 저장된 검사 결과) */
  initialValue?: Partial<QualityInspectionInput>;
  onSave: (value: QualityInspectionInput) => void;
  saving?: boolean;
};

/**
 * [1702] 계획생산 작업검사 `품질검사` 팝업 — 모양은 [1701] 출하검사 팝업과 같은 공통 FormPopup.
 * 칸은 저장 API(`PUT /qlt/etc-insp`)에 맞춘다 (2026-10-27 결정): 검사일 · 양품수량 · 불량수량 ·
 * 판정 · 비고(검사 내용). 구버전 시안(3824:55909)의 검사항목 · 검사수량은 API 에 없다.
 */
export const QualityInspectionModal = ({
  open,
  onClose,
  initialValue,
  onSave,
  saving = false,
}: QualityInspectionModalProps) => {
  const [value, setValue] = useState<QualityInspectionInput>(EMPTY_INPUT);
  const update = (patch: Partial<QualityInspectionInput>) =>
    setValue((prev) => ({ ...prev, ...patch }));

  // 열 때마다 고른 행의 값으로 다시 채운다
  useEffect(() => {
    if (open) setValue({ ...EMPTY_INPUT, ...initialValue });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 여는 순간의 값만 쓴다
  }, [open]);

  return (
    <FormPopup
      open={open}
      title="품질검사"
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
          label: "양품수량",
          field: (
            <NumberBox
              value={value.goodQty ?? undefined}
              format={QUANTITY_FORMAT}
              min={0}
              onValueChange={(qty) => update({ goodQty: qty ?? null })}
            />
          ),
        },
        {
          label: "불량수량",
          field: (
            <NumberBox
              value={value.defectiveQty ?? undefined}
              format={QUANTITY_FORMAT}
              min={0}
              onValueChange={(qty) => update({ defectiveQty: qty ?? null })}
            />
          ),
        },
        {
          label: "판정",
          field: (
            <Select
              data={JUDGEMENT_OPTIONS}
              value={value.judgement}
              onChange={(judgement) => update({ judgement })}
            />
          ),
        },
        {
          label: "비고",
          field: (
            <TextBox
              value={value.remark}
              valueChangeEvent="input"
              onValueChange={(remark) => update({ remark })}
            />
          ),
        },
      ]}
    />
  );
};
