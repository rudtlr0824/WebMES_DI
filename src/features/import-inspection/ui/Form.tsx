import { DatePicker, PanelHeader, Select, SelectPrompt } from "@/shared";
import "./styles.scss";

export type InspectionOption = { label: string; value: string };

/** 수입검사 칸 값 — 숫자도 입력 중인 글자 그대로 받는다 */
export type InspectionFormValues = {
  inspDt: string;
  /** 검사항목 코드 (Q-011) */
  inspCd: string;
  /** 검사수량 */
  inspQty: string;
  inspFlg: string;
};

type ImportInspectionFormProps = {
  /** 고른 수입검사의 키 — 바뀌면 칸을 새로 그린다. 없으면 안내만 보인다 */
  inspectionKey: string | null;
  values: InspectionFormValues | null;
  onChange: (update: Partial<InspectionFormValues>) => void;
  options: {
    verdict: InspectionOption[];
    /** 검사항목 (Q-011) */
    inspectionItem: InspectionOption[];
  };
  /** 검사수량 칸이 받는 글자 (소수 자리) */
  quantityPattern: RegExp;
};

const EMPTY_OPTION: InspectionOption = { label: "", value: "" };

/** 목록에 없는 값(예: 지금은 없는 코드)도 그대로 보이도록 옵션에 붙이고, 빈 값을 앞에 둔다 */
const withValue = (options: InspectionOption[], value: string, label?: string) => {
  const base = options.some((o) => o.value === "") ? options : [EMPTY_OPTION, ...options];
  return !value || base.some((o) => o.value === value)
    ? base
    : [...base, { label: label || value, value }];
};

/**
 * VER.3 [1700] 수입검사 — 모양은 [1100] 상세정보 표(라벨 120 + 값, 줄 36, 한 줄에 둘).
 * 칸은 `PUT /qlt/tmp`(수입검사 품질검사 결과 수정)의 값이다. 저장은 리본 `저장`.
 * 경식님 2026-10-30: 시안(3411:29394)처럼 네 칸만 둔다 — 양품 · 불량수량, 원자재 제조일자,
 * 규격검사 · 도막두께 여부, 비고, 규격코드 · 실측값은 숨긴다.
 *   [검사일 | 검사항목] [검사수량 | 판정]
 * 검사항목은 출하검사와 같은 Q-011 콤보, 검사수량은 서버가 더해 준 양품 + 불량수량이다.
 */
export const ImportInspectionForm = ({
  inspectionKey,
  values,
  onChange,
  options,
  quantityPattern,
}: ImportInspectionFormProps) => (
  <div className="import-inspection-form panel">
    <PanelHeader title="수입검사" />
    {!inspectionKey || !values ? (
      <SelectPrompt text="수입검사 목록에서 항목을 선택해 주세요." />
    ) : (
      // 다른 건으로 바뀌면 칸을 새로 그린다 — DevExtreme 날짜 · 콤보는 값이 바깥에서 바뀌어도
      // 변경 이벤트를 내는데, 그때 핸들러가 이전 건을 들고 있어 값이 섞였다 ([1304] 와 같다)
      <div key={inspectionKey} className="import-inspection-form__grid">
        <div className="import-inspection-form__cell">
          <span className="import-inspection-form__label">검사일</span>
          <div className="import-inspection-form__value">
            <DatePicker value={values.inspDt} onChange={(inspDt) => onChange({ inspDt })} />
          </div>
        </div>
        <div className="import-inspection-form__cell">
          <span className="import-inspection-form__label">검사항목</span>
          <div className="import-inspection-form__value">
            <Select
              data={withValue(options.inspectionItem, values.inspCd)}
              value={values.inspCd}
              onChange={(inspCd) => onChange({ inspCd: String(inspCd ?? "") })}
            />
          </div>
        </div>
        <div className="import-inspection-form__cell">
          <span className="import-inspection-form__label">검사수량</span>
          <div className="import-inspection-form__value">
            <input
              className="import-inspection-form__input import-inspection-form__input--editable import-inspection-form__input--right"
              aria-label="검사수량"
              inputMode="decimal"
              value={values.inspQty}
              onChange={(e) => {
                const next = e.target.value.trim();
                if (quantityPattern.test(next)) onChange({ inspQty: next });
              }}
            />
          </div>
        </div>
        <div className="import-inspection-form__cell">
          <span className="import-inspection-form__label">판정</span>
          <div className="import-inspection-form__value">
            <Select
              data={withValue(options.verdict, values.inspFlg)}
              value={values.inspFlg}
              onChange={(inspFlg) => onChange({ inspFlg: String(inspFlg ?? "") })}
            />
          </div>
        </div>
      </div>
    )}
  </div>
);
