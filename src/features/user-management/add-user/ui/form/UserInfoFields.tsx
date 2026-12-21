import { FormikInput, Input, Button, Select, DatePicker } from "@/shared";
import { Field, type FieldProps } from "formik";

export type UserInfoFieldsProps = {
  groupOptions?: { value: string; label: string }[];
  workplaceOptions?: { value: string; label: string }[];
  positionOptions?: { value: string; label: string }[];
  isEdit?: boolean;
};

/**
 * VER.3 [1003] 유저 정보 — 시안 `6227:69185`.
 *
 * 섹션(유저 정보 / 사원 명부) 구분과 '접기' 는 없어지고 모든 항목이 한 번에
 * 보이는 하나의 표가 된다:
 *
 * > 기존 디자인에 있는 '섹션별 구분(사원명부 등)' 및 '접기' 기능은 이번 시안
 * > 변경건에서 삭제 됩니다. 해당 정보가 한번에 나와야 하기 때문에 수정되었습니다.
 * > (2026-07-28)
 *
 * 표는 라벨 120 / 입력 230 을 한 쌍으로 한 행에 세 쌍씩 놓고, 마지막 메모 행만
 * 남은 폭을 모두 쓴다.
 */
export const UserInfoFields: React.FC<UserInfoFieldsProps> = ({
  groupOptions = [],
  workplaceOptions = [],
  positionOptions = [],
  isEdit = false,
}) => {
  return (
    <div className="user-info">
      {/* 1행 — 아이디 · 패스워드 · 사업장 */}
      <span className="user-info__label">아이디</span>
      <div className="user-info__field">
        <FormikInput
          className="custom-input__shadow"
          label=""
          name="userId"
          showError
          disabled={isEdit}
        />
      </div>

      <span className="user-info__label">패스워드</span>
      <div className="user-info__field user-info__field--password">
        <Field name="password">
          {({ field, meta }: FieldProps) => (
            <Input
              className="custom-input__shadow"
              type="password"
              error={Boolean(meta.touched && meta.error)}
              errorMessage={meta.error}
              {...field}
            />
          )}
        </Field>
        {/* 시안(6227:69208)의 버튼은 "변경" 이다. "퇴사" 는 아래 퇴사일 옆
            체크박스가 담당한다 */}
        <Button className="user-info__password-btn">변경</Button>
      </div>

      <span className="user-info__label">사업장</span>
      <div className="user-info__field">
        <Field name="workplace">
          {({ field, form, meta }: FieldProps) => (
            <Select
              name={field.name}
              data={workplaceOptions}
              value={field.value}
              error={Boolean(meta.touched && meta.error)}
              errorMessage={meta.error}
              onChange={(value) => form.setFieldValue(field.name, value)}
              onBlur={() => form.setFieldTouched(field.name)}
            />
          )}
        </Field>
      </div>

      {/* 2행 — 부서 · 입사일 · 퇴사일 */}
      <span className="user-info__label">부서</span>
      <div className="user-info__field">
        <Field name="department">
          {({ field, form, meta }: FieldProps) => (
            <Select
              name={field.name}
              data={groupOptions}
              value={field.value}
              error={Boolean(meta.touched && meta.error)}
              errorMessage={meta.error}
              onChange={(value) => form.setFieldValue(field.name, value)}
              onBlur={() => form.setFieldTouched(field.name)}
            />
          )}
        </Field>
      </div>

      <span className="user-info__label">입사일</span>
      <div className="user-info__field">
        <Field name="joiningDate">
          {({ field, form, meta }: FieldProps) => (
            <DatePicker
              {...field}
              error={Boolean(meta.touched && meta.error)}
              errorMessage={meta.error}
              onChange={(value) => form.setFieldValue(field.name, value)}
              onBlur={() => form.setFieldTouched(field.name)}
            />
          )}
        </Field>
      </div>

      <span className="user-info__label">퇴사일</span>
      <div className="user-info__field user-info__field--quit">
        <Field name="retired">
          {({ field, form }: FieldProps) => (
            <>
              <Field name="quitDate">
                {({ field: qField, form: qForm, meta: qMeta }: FieldProps) => (
                  <DatePicker
                    {...qField}
                    disabled={!field.value}
                    error={Boolean(qMeta.touched && qMeta.error)}
                    errorMessage={qMeta.error}
                    onChange={(value) => qForm.setFieldValue("quitDate", value)}
                    onBlur={() => qForm.setFieldTouched("quitDate")}
                  />
                )}
              </Field>
              <label className="user-info__retired-checkbox">
                <input
                  type="checkbox"
                  checked={!!field.value}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    form.setFieldValue("retired", checked);
                    form.setFieldValue(
                      "quitDate",
                      checked
                        ? (() => {
                            const d = new Date();
                            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
                          })()
                        : ""
                    );
                    form.setFieldTouched("quitDate", false);
                  }}
                />
                <span>퇴사</span>
              </label>
            </>
          )}
        </Field>
      </div>

      {/* 3행 — 이름 · 직책 · 이메일 */}
      <span className="user-info__label">이름</span>
      <div className="user-info__field">
        <FormikInput
          className="custom-input__shadow"
          label=""
          name="name"
          showError
        />
      </div>

      <span className="user-info__label">직책</span>
      <div className="user-info__field">
        <Field name="position">
          {({ field, form, meta }: FieldProps) => (
            <Select
              name={field.name}
              data={positionOptions}
              value={field.value}
              error={Boolean(meta.touched && meta.error)}
              errorMessage={meta.error}
              onChange={(value) => form.setFieldValue(field.name, value)}
              onBlur={() => form.setFieldTouched(field.name)}
            />
          )}
        </Field>
      </div>

      <span className="user-info__label">이메일</span>
      <div className="user-info__field">
        <FormikInput
          className="custom-input__shadow"
          label=""
          name="email"
          showError
        />
      </div>

      {/* 4행 — 주소 · 전화번호 · 핸드폰 */}
      <span className="user-info__label">주소</span>
      <div className="user-info__field">
        <FormikInput
          className="custom-input__shadow"
          label=""
          name="address"
          showError
        />
      </div>

      <span className="user-info__label">전화번호</span>
      <div className="user-info__field">
        <FormikInput
          className="custom-input__shadow"
          label=""
          name="phoneNumber"
          showError
        />
      </div>

      <span className="user-info__label">핸드폰</span>
      <div className="user-info__field">
        <FormikInput
          className="custom-input__shadow"
          label=""
          name="cellPhone"
          showError
        />
      </div>

      {/* 5행 — 메모. 시안(6227:69263)에서 라벨 120, 입력이 남은 폭 전체 */}
      <span className="user-info__label user-info__label--memo">메모</span>
      <div className="user-info__field user-info__field--memo">
        <Field name="memo">
          {({ field }: FieldProps) => (
            <textarea
              className="user-info__textarea custom-input__shadow"
              {...field}
              value={field.value ?? ""}
            />
          )}
        </Field>
      </div>
    </div>
  );
};
