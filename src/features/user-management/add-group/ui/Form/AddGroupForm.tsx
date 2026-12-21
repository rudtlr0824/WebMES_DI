import { Form, Formik, Field, type FieldProps } from "formik";
import { useEffect } from "react";
import type { AddGroupFormValues, AddGroupFormProps } from "../../model/types";
import { addGroupValidationSchema } from "../../model/validation";
import { FormikInput, Select } from "@/shared";
import { useAddGroup } from "../../model/useAddGroup";
import "./styles.scss";

const defaultGroupValues: AddGroupFormValues = {
  parentGroup: "",
  groupName: "",
  groupDesc: "",
};

export const AddGroupFrom: React.FC<AddGroupFormProps> = ({
  formRef,
  initialValues: initialValuesProp,
  groupOptions = [],
  onSuccess,
  groupId,
  mode = "create",
  onPendingChange,
}) => {
  const { addGroup, isPending } = useAddGroup({ onSuccess, groupId, mode });
  useEffect(() => {
    onPendingChange?.(isPending);
  }, [isPending, onPendingChange]);
  const parentGroupOptions = [
    { value: "", label: "선택 안함" },
    ...groupOptions,
  ];
  return (
    <Formik<AddGroupFormValues>
      initialValues={{
        ...defaultGroupValues,
        ...initialValuesProp,
      }}
      validationSchema={addGroupValidationSchema}
      onSubmit={async (values) => {
        await addGroup(values);
      }}
      innerRef={formRef}
    >
      {() => (
        /*
         * VER.3 [1003] 그룹 선택 시안 `6227:68562` — 유저 정보와 같은 표:
         * 라벨 120 + 값, 한 줄 36 에 두 쌍(상위그룹 · 그룹명), 아래 그룹설명이
         * 남은 높이를 모두 쓴다. 예전에는 VER.2 카드(`그룹 정보` 제목, 라벨이 입력
         * 위, 안쪽 여백 16)였다 (하산 2026-10-17 PPT 10쪽).
         * 이름은 시안처럼 띄어쓰지 않는다 — 단 첫 칸은 시안 글자 `그룹정보` 대신
         * 실제로 고르는 값인 `상위그룹` 으로 둔다 (디자이너 확인 필요).
         */
        <Form className="add-group__form">
          <div className="group-info">
            <span className="group-info__label">상위그룹</span>
            <div className="group-info__field">
              <Field name="parentGroup">
                {({ field, form, meta }: FieldProps<string>) => (
                  <Select
                    label=""
                    name={field.name}
                    data={parentGroupOptions}
                    value={field.value}
                    onChange={(value) => form.setFieldValue(field.name, value)}
                    onBlur={() => form.setFieldTouched(field.name)}
                    error={Boolean(meta.touched && meta.error)}
                    errorMessage={meta.error}
                  />
                )}
              </Field>
            </div>

            <span className="group-info__label">그룹명</span>
            <div className="group-info__field">
              <FormikInput
                className="custom-input__shadow"
                label=""
                name="groupName"
                showError
              />
            </div>

            <span className="group-info__label group-info__label--desc">
              그룹설명
            </span>
            <div className="group-info__field group-info__field--desc">
              <Field name="groupDesc">
                {({ field }: FieldProps<string>) => (
                  <textarea
                    className="group-info__textarea custom-input__shadow"
                    {...field}
                    value={field.value ?? ""}
                  />
                )}
              </Field>
            </div>
          </div>
        </Form>
      )}
    </Formik>
  );
};
