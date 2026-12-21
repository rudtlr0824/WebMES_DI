import { useMemo } from "react";
import { DatePicker, FormikInput, Select, toCodeOptions } from "@/shared";
import { useSysCodeByClass } from "@/entities/sys-code";
import { Field, type FieldProps, useFormikContext } from "formik";
import type { OrderRegistryEntries } from "../../model";
import "./style.scss";

/** 사업장 콤보는 시스템 코드 A-001 (100 본사 / 200 공장) — 백엔드 답변 B4 (2026-10-08) */
const WORKPLACE_CLASS_CODE = "A-001";

export const OrderInfoForm = ({
  showRequiredErrors = false,
}: {
  showRequiredErrors?: boolean;
}) => {
  const { values, initialValues, setFieldValue } =
    useFormikContext<OrderRegistryEntries>();

  const { data: workplaceData = [] } = useSysCodeByClass(WORKPLACE_CLASS_CODE);
  const workplaceOptions = useMemo(
    () => toCodeOptions(workplaceData, { code: "clssCd", name: "clssDesc" }),
    [workplaceData],
  );
  const fieldClass = (name: keyof OrderRegistryEntries, required = false) =>
    "custom-input__shadow" +
    (values[name] !== initialValues[name] ? " field-state--edited" : "") +
    (required && showRequiredErrors && !String(values[name] ?? "").trim()
      ? " field-state--required-error"
      : "");

  // 표의 두 줄 — [1301] 순서 그대로 (수주 번호 · 사업장 / 수주 일자 · 납기일)
  return (
    <>
      <div className="board-detail__row">
        <div className="board-detail__label">수주번호</div>
        <div className="board-detail__value">
          <FormikInput
            className={fieldClass("orderNumber")}
            label=""
            name="orderNumber"
            disabled
          />
        </div>
        <div className="board-detail__label">사업장</div>
        <div className="board-detail__value">
          <Select
            className={fieldClass("workplace")}
            data={workplaceOptions}
            value={values.workplace || ""}
            onChange={(code: string) =>
              void setFieldValue("workplace", code ?? "")
            }
            placeholder="사업장을 선택하세요"
          />
        </div>
      </div>
      <div className="board-detail__row">
        <div className="board-detail__label">수주일자</div>
        <div className="board-detail__value">
          <Field name="orderReceiptDate">
            {({ field, form, meta }: FieldProps) => (
              <DatePicker
                className={fieldClass("orderReceiptDate", true)}
                {...field}
                error={Boolean(meta.touched && meta.error)}
                errorMessage={meta.error}
                onChange={(value) => form.setFieldValue(field.name, value)}
                onBlur={() => form.setFieldTouched(field.name)}
              />
            )}
          </Field>
        </div>
        <div className="board-detail__label">납기일</div>
        <div className="board-detail__value">
          <Field name="dueDate">
            {({ field, form, meta }: FieldProps) => (
              <DatePicker
                className={fieldClass("dueDate", true)}
                {...field}
                error={Boolean(meta.touched && meta.error)}
                errorMessage={meta.error}
                onChange={(value) => form.setFieldValue(field.name, value)}
                onBlur={() => form.setFieldTouched(field.name)}
              />
            )}
          </Field>
        </div>
      </div>
    </>
  );
};
