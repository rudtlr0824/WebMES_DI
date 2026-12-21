import { useRef, type ReactNode } from "react";
import { CodeSelectBox, DatePicker, Input } from "@/shared";
import { toCodeOptions } from "@/shared/utils/code-options";
import type { CoCallItem } from "../../../purchase-order-registration/api";
import type { OrderInfoReadOnly } from "../../../purchase-order-registration/model/types";
import {
  SelectIcon,
  readFileAsDataUrl,
  toDownloadHref,
} from "../../../purchase-order-registration/ui/order-info-form/OrderInfoForm";
import "../../../purchase-order-registration/ui/order-info-form/styles.scss";
import type { MrpOrderValues } from "../../model/types";

type FieldProps = {
  label: string;
  /** 저장을 막은 칸에 커서를 둘 때 찾는 이름 (`data-field`) */
  field?: string;
  /** 시안에서 라벨 뒤에 `*` 가 붙은 칸 */
  required?: boolean;
  /** 두 칸 폭 — 시안 넷째 줄의 `발주비고` (887) */
  span2?: boolean;
  children: ReactNode;
};

/** 표의 한 칸 — 라벨(120) + 값. 모양은 구매발주등록 폼과 같은 클래스를 쓴다 */
const Field = ({ label, field, required, span2, children }: FieldProps) => (
  <div
    data-field={field}
    className={[
      "order-info-form__field",
      span2 && "order-info-form__field--span2",
    ]
      .filter(Boolean)
      .join(" ")}
  >
    <span className="order-info-form__label">
      {label}
      {required && <span className="required">*</span>}
    </span>
    <div className="order-info-form__control">{children}</div>
  </div>
);

type MrpOrderInfoFormProps = {
  values: MrpOrderValues;
  readOnlyValues: OrderInfoReadOnly;
  /** 연계 수주번호 — 읽기 전용 */
  linkedOrderNo: string;
  purchasers: CoCallItem[];
  purchasersLoading?: boolean;
  /** 발주를 고르지도, 새 발주를 열지도 않았으면 잠근다 */
  disabled?: boolean;
  /** 첨부파일은 수정 API 만 받아 저장된 발주에서만 고른다 */
  canAttach?: boolean;
  onChange: (patch: Partial<MrpOrderValues>) => void;
};

/**
 * 상세정보 — 시안 6507:66957 그대로 네 줄:
 * 발주번호 · 수주번호 · 매입처* / 발주일자 · 발주명 · 계약서 /
 * 대금지급조건 · 대분류 · 중분류 / 파일등록 · 발주비고(두 칸).
 *
 * 시안의 발주명 · 계약서 · 대분류 는 콤보지만 고를 목록(코드)이 정해지지 않았다 —
 * 서버에도 자유 글자로 들어 있어(`pur_nm` · `pur_ctrt_nm` · `pur_n1st_cd`) 글자 칸으로 둔다.
 * 파일등록은 구매발주등록과 같은 파일 이름 + 업로드 · 삭제.
 */
export const MrpOrderInfoForm = ({
  values,
  readOnlyValues,
  linkedOrderNo,
  purchasers,
  purchasersLoading,
  disabled = false,
  canAttach = false,
  onChange,
}: MrpOrderInfoFormProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const purchaserOptions = toCodeOptions(purchasers, {
    code: "coNo",
    name: "coNm",
  });

  const handleFilePick = async (file: File | undefined) => {
    if (!file) return;
    const data = await readFileAsDataUrl(file);
    onChange({ pendingFile: { name: file.name, data } });
  };

  // 새로 고른 파일이 있으면 그 이름, 없으면 서버에 있는 파일
  const fileName = values.pendingFile?.name ?? readOnlyValues.fileName;
  const savedFileHref =
    !values.pendingFile && readOnlyValues.fileData
      ? toDownloadHref(readOnlyValues.fileData)
      : null;

  const text = (key: keyof MrpOrderValues) => ({
    value: String(values[key] ?? ""),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      onChange({ [key]: e.target.value } as Partial<MrpOrderValues>),
    disabled,
  });

  return (
    <section className="order-info-form">
      <div className="order-info-form__grid">
        <Field label="발주번호">
          {/* 발주번호는 저장할 때 서버가 발번한다 */}
          <Input
            value={values.orderNumber}
            placeholder="저장 시 자동 부여"
            disabled
            readOnly
          />
        </Field>
        <Field label="수주번호">
          {/* 조회 조건에서 고른 수주 — 발주를 만든 뒤에는 바꾸지 않는다 */}
          <Input value={linkedOrderNo} disabled readOnly />
        </Field>
        <Field label="매입처" field="purchaserCode" required>
          <div className="custom__select-wrapper">
            <CodeSelectBox
              data={purchaserOptions}
              value={values.purchaserCode}
              onChange={(value) => onChange({ purchaserCode: value })}
              placeholder="매입처 선택"
              loading={purchasersLoading}
              disabled={disabled}
            />
            <SelectIcon loading={purchasersLoading} />
          </div>
        </Field>

        <Field label="발주일자" field="orderDate">
          <DatePicker
            value={values.orderDate}
            onChange={(value) => onChange({ orderDate: value })}
            disabled={disabled}
          />
        </Field>
        <Field label="발주명">
          <Input {...text("orderName")} />
        </Field>
        <Field label="계약서">
          <Input {...text("contractName")} />
        </Field>

        <Field label="대금지급조건">
          <Input {...text("paymentTerms")} />
        </Field>
        <Field label="대분류">
          <Input {...text("majorClass")} />
        </Field>
        <Field label="중분류">
          <Input {...text("minorClass")} />
        </Field>

        <Field label="파일등록">
          <div className="order-info-form__file">
            {savedFileHref ? (
              <a
                className="order-info-form__file-name order-info-form__file-name--link"
                href={savedFileHref}
                download={fileName}
                title={`${fileName} 내려받기`}
              >
                {fileName}
              </a>
            ) : (
              <span
                className={[
                  "order-info-form__file-name",
                  disabled && "order-info-form__file-name--disabled",
                ]
                  .filter(Boolean)
                  .join(" ")}
                title={fileName}
              >
                {fileName}
              </span>
            )}
            <div className="order-info-form__file-actions">
              <button
                type="button"
                className="order-info-form__file-btn"
                disabled={disabled || !canAttach}
                title={
                  canAttach ? undefined : "발주를 저장한 뒤 첨부할 수 있습니다."
                }
                onClick={() => fileInputRef.current?.click()}
              >
                업로드
              </button>
              {/* 방금 고른(저장 전) 파일만 뺀다 — 저장된 파일을 지우는 API 는 없다 */}
              <button
                type="button"
                className="order-info-form__file-btn"
                disabled={disabled || !values.pendingFile}
                onClick={() => onChange({ pendingFile: null })}
              >
                삭제
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              hidden
              onChange={(e) => {
                void handleFilePick(e.target.files?.[0]);
                // 같은 파일을 다시 골라도 onChange 가 오도록 비운다
                e.target.value = "";
              }}
            />
          </div>
        </Field>
        <Field label="발주비고" span2>
          <Input {...text("note")} />
        </Field>
      </div>
    </section>
  );
};
