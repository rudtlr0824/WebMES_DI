import { useRef, type ReactNode } from "react";
import { CodeSelectBox, DatePicker, Input } from "@/shared";
import { ChevronDown, LoaderCircle } from "lucide-react";
import { toCodeOptions } from "@/shared/utils/code-options";
import { useSysCodeByClass } from "@/entities/sys-code";
import type { CoCallItem } from "../../api";
import type { OrderInfoReadOnly, OrderInfoValues } from "../../model/types";
import "./styles.scss";

/*
 * 상세 정보 — 발주 정보 표. 라벨 왼쪽(회색 칸) · 값 오른쪽, 한 줄에 세 칸,
 * 맨 아래 비고는 한 줄 전체 — 품목마스터관리 상세(VER.3 [1100])와 같은 모양
 * (하산 2026-10-17 PPT 1·2쪽: "Sample(품목마스터관리) 과 똑같이").
 * VER.3 MRP발주서등록 상세정보(6507:66956)도 같은 표이고 `접기` 가 없어 뺐다.
 *
 * 10-08 하산 요청으로 [1500] 카드(라벨 위 · 두 칸 · 접기)로 바꿨었다 (#badff364).
 * 이번 요청으로 다시 표로 돌아온다. 칸은 그대로:
 * 발주번호 · 매입처 · 발주일자 / 통화단위 · 납기일 · 파일 / 비고.
 * 버튼(추가·저장·삭제·인쇄)은 다른 화면처럼 리본에 둔다.
 *
 * 그 밖에 쓰기 API 가 받는 값은 [1500] 이 실제로 읽고 쓰는 값만 둔다. 발주명 / 계약명 / 지급조건 /
 * 발주 품목코드는 2026-08-28 에 가려 둔 그대로다 — 쓰기 API 는 받으므로
 * (`pur_nm`, `pur_ctrt_nm`, `py_gv_cndtn`, `pur_itm_cd`) 조회한 값을 저장 때
 * 그대로 돌려보내고, 필요해지면 칸만 되살리면 된다.
 */

export type OrderInfoFormProps = {
  values: OrderInfoValues;
  readOnlyValues: OrderInfoReadOnly;
  purchasers: CoCallItem[];
  purchasersLoading?: boolean;
  /** 마스터 행도 없고 신규 등록 중도 아니면 폼을 잠근다 */
  disabled?: boolean;
  /**
   * 첨부파일을 고를 수 있는지 — 파일은 수정 API(`PUT /pur/ord/mst/{no}`)
   * 만 받아서, 발주번호가 생긴 뒤(저장된 발주)에만 붙일 수 있다
   */
  canAttach?: boolean;
  onChange: (patch: Partial<OrderInfoValues>) => void;
};

type FieldProps = {
  label: string;
  /** 저장을 막은 칸에 커서를 둘 때 찾는 이름 (`data-field`) */
  field?: string;
  /** 저장 때 비어 있으면 막는 칸 — 품목마스터관리처럼 라벨 뒤에 `*` */
  required?: boolean;
  children: ReactNode;
};

/** 표의 한 칸 — 라벨(회색 120) + 값 */
const Field = ({ label, field, required, children }: FieldProps) => (
  <div data-field={field} className="order-info-form__field">
    <span className="order-info-form__label">
      {label}
      {required && <span className="required">*</span>}
    </span>
    <div className="order-info-form__control">{children}</div>
  </div>
);

/** 첨부파일을 API 가 받는 문자열(data URL)로 읽는다 — 공지사항과 같은 방식 */
export const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

/** 저장된 파일 내용 → 내려받기 링크. data URL 이 아니면 base64 로 본다 */
export const toDownloadHref = (data: string) =>
  data.startsWith("data:")
    ? data
    : `data:application/octet-stream;base64,${data}`;

/** 시스템분류코드 S-007 통화코드 — 구매단가관리와 같은 목록 */
const CURRENCY_CLSS_TP_CD = "S-007";

/** 콤보 오른쪽 아이콘 — CodeSelectBox 는 화살표를 그리지 않아 공용 Select 와 같은 아이콘을 얹는다 */
export const SelectIcon = ({ loading }: { loading?: boolean }) =>
  loading ? (
    <LoaderCircle
      className="custom__select-icon custom__select-icon--spin"
      size={18}
      color="#B4B5B9"
    />
  ) : (
    <ChevronDown
      className="custom__select-icon order-info-form__select-icon"
      size={20}
      color="#B4B5B9"
    />
  );

export const OrderInfoForm = ({
  values,
  readOnlyValues,
  purchasers,
  purchasersLoading,
  disabled = false,
  canAttach = false,
  onChange,
}: OrderInfoFormProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const purchaserOptions = toCodeOptions(purchasers, {
    code: "coNo",
    name: "coNm",
  });
  const { data: currencyCodes, isLoading: currencyLoading } =
    useSysCodeByClass(CURRENCY_CLSS_TP_CD);
  const currencyOptions = toCodeOptions(currencyCodes, {
    code: "clssCd",
    name: "clssDesc",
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
        <Field label="매입처" field="purchaserCode" required>
          {/* 시안의 Icon/Arrow down */}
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
        <Field label="발주일자" field="orderDate" required>
          <DatePicker
            value={values.orderDate}
            onChange={(value) => onChange({ orderDate: value })}
            disabled={disabled}
          />
        </Field>

        {/* 통화 단위 — 시안 [1500] 의 KRW 콤보. 예전에는 발주 API 에 통화
            칸이 없어 KRW 로 잠가 두었다. 2026-10-09 백엔드가 insert·update·
            조회에 `currCd` 를 더해(F1) S-007 통화코드로 고르고 저장한다.
            새 발주는 KRW 로 시작한다. 닫힌 칸은 시안처럼 코드(KRW)를 보이고
            목록에서 코드명을 함께 본다 */}
        <Field label="통화단위" field="currencyCode">
          <div className="custom__select-wrapper">
            <CodeSelectBox
              data={currencyOptions}
              value={values.currencyCode}
              onChange={(value) => onChange({ currencyCode: value })}
              closedDisplay="code"
              placeholder="통화 선택"
              loading={currencyLoading}
              disabled={disabled}
            />
            <SelectIcon loading={currencyLoading} />
          </div>
        </Field>
        <Field label="납기일">
          <DatePicker
            value={values.dueDate}
            onChange={(value) => onChange({ dueDate: value })}
            disabled={disabled}
          />
        </Field>
        {/* 파일 — 품목마스터관리 `이미지` 칸과 같은 모양: 글자 칸 + 업로드 · 삭제 */}
        <Field label="파일">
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
              {/* 삭제 — 아직 저장하지 않은, 방금 고른 파일만 뺀다. 저장된
                  파일을 지우는 API 는 없다 (값이 있을 때만 바꾼다) */}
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
      </div>

      {/* 비고 — 품목마스터관리 비고 줄과 같다. 상세 정보 칸을 스플리터로
          끌어내리면 남은 높이만큼 커진다 (10-06 "비고 kengaysin") */}
      <div className="order-info-form__remarks">
        <label
          className="order-info-form__label"
          htmlFor="order-info-form-remarks"
        >
          비고
        </label>
        <div className="order-info-form__remarks-control">
          <textarea
            id="order-info-form-remarks"
            className="order-info-form__textarea"
            value={values.note}
            onChange={(e) => onChange({ note: e.target.value })}
            disabled={disabled}
          />
        </div>
      </div>
    </section>
  );
};
