import type { ReactNode } from "react";
import { DatePicker, PanelHeader, Select } from "@/shared";
import { formatNumber } from "@/shared/utils";
import {
  draftDiscount,
  draftTotal,
  type CollectionDraft,
} from "../model/draft";

export type FormOption = { label: string; value: string };

/** 목록에 없는 값(예: 지금은 없는 담당자)도 그대로 보이도록 옵션에 붙인다 */
const withValue = (options: FormOption[], value: string) =>
  !value || options.some((o) => o.value === value)
    ? options
    : [...options, { label: value, value }];

/** 계산 금액 칸 — 잠금, 쉼표를 넣어 오른쪽에 (총수금액 · 할인액) */
const LockedAmount = ({ label, value }: { label: string; value: number | null }) => (
  <input
    className="board-detail__input collection-form__locked collection-form__amount"
    aria-label={label}
    readOnly
    tabIndex={-1}
    value={value === null ? "" : formatNumber(value, "amount")}
  />
);

type CollectionFormProps = {
  draft: CollectionDraft | null;
  onChange: (patch: Partial<CollectionDraft>) => void;
  /** 담당자 — S-042 수금등록(담당자) 이름 (값도 이름, API 는 cltUsrNm) */
  managerOptions: FormOption[];
  /** 수금방법 코드 (cltCd, S-034 수금구분) */
  methodOptions: FormOption[];
  /** 입금정보 코드 (cltBilCd, S-035 입금방법) */
  depositOptions: FormOption[];
};

/** 줄 안의 작은 이름표 (할인율 · 할인액 · 차손처리) — 시안 Regular 12 #414956 */
const InlineField = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="collection-form__inline">
    <span className="collection-form__inline-label">{label}</span>
    {children}
  </label>
);

/**
 * 수금등록 — 시안 7402:148479 (유진선 2026-10-26 등록폼 디자인): 어두운 머리 32 + 수금번호 줄 28,
 * 라벨 칸 120 은 #434A4F 바탕 흰 글자, 줄 36.
 * [수금번호 | 수금일자 | 거래처] [담당자 | 입금정보 (방법 120 + 계좌)] [수금방법]
 * [총수금액 — 칸 안에 총수금액 150 · 할인율 150 · 할인액 150 · 차손처리] [비고 — 남은 높이].
 * 라벨 칸은 시안처럼 세로로 한 줄에 선다 (입금정보는 수금일자 아래).
 * 수금방법은 시안에 없는 칸 — 개발명세서대로 넣되, 입금정보 줄에 끼우면 라벨 줄이 어긋나서
 * 그 아래 따로 한 줄을 둔다 (2026-10-26).
 * 수금번호 · 총수금액 · 할인액은 계산 칸이라 잠금 (#EBEDEF), 거래처는 고른 수주에서 정해진다.
 * 총수금액은 수주별 수금내역 수금액의 합, 할인액은 그 줄들 할인액의 합 (노션 7-3 · 7-4).
 * 수금번호는 저장할 때 서버가 매긴다.
 * 입금정보 줄 — 앞 칸(120)은 입금정보 코드(cltBilCd), 뒤 칸은 계좌정보 입력(bankAcctNm).
 */
export const CollectionForm = ({
  draft,
  onChange,
  managerOptions,
  methodOptions,
  depositOptions,
}: CollectionFormProps) => {
  const disabled = !draft;

  return (
    <div className="collection-form panel panel--list">
      <PanelHeader title="수금등록" />
      {/* 시안 7281:74680 — 수금번호를 한 번 더 크게 보여 주는 줄 (없으면 `-`) */}
      <div className="collection-form__no">{draft?.cltBilNo ?? "-"}</div>
      {/* 다른 수금으로 바뀌면 칸을 새로 그린다 — DevExtreme 날짜 · 콤보는 값이 바깥에서
          바뀌어도 변경 이벤트를 내는데, 그때 핸들러가 이전 수금을 들고 있어 새 수금의
          수금일자가 비거나 이전 수금에 덮였다 (2026-10-22) */}
      <div
        key={draft ? (draft.cltBilNo ?? "new") : "empty"}
        className="board-detail collection-form__table"
      >
        <div className="board-detail__row">
          <div className="board-detail__label">수금번호</div>
          <div className="board-detail__value">
            <input
              className="board-detail__input collection-form__locked"
              aria-label="수금번호"
              readOnly
              tabIndex={-1}
              value={draft?.cltBilNo ?? ""}
            />
          </div>
          <div className="board-detail__label">수금일자</div>
          <div className="board-detail__value">
            <DatePicker
              value={draft?.cltBilDt ?? ""}
              disabled={disabled}
              onChange={(cltBilDt) => onChange({ cltBilDt })}
            />
          </div>
          <div className="board-detail__label">거래처</div>
          <div className="board-detail__value">
            <Select
              data={draft ? [{ label: draft.coNm || draft.coNo, value: draft.coNo }] : []}
              value={draft?.coNo ?? ""}
              disabled
            />
          </div>
        </div>

        <div className="board-detail__row">
          <div className="board-detail__label">담당자</div>
          <div className="board-detail__value">
            <Select
              data={withValue(managerOptions, draft?.cltUsrNm ?? "")}
              value={draft?.cltUsrNm ?? ""}
              disabled={disabled}
              onChange={(cltUsrNm) => onChange({ cltUsrNm })}
            />
          </div>
          <div className="board-detail__label">입금정보</div>
          <div className="board-detail__value collection-form__pay">
            <div className="collection-form__pay-method">
              <Select
                data={withValue(depositOptions, draft?.cltBilCd ?? "")}
                value={draft?.cltBilCd ?? ""}
                disabled={disabled}
                onChange={(cltBilCd) => onChange({ cltBilCd })}
              />
            </div>
            <div className="collection-form__account">
              <input
                className="board-detail__input"
                aria-label="계좌정보"
                disabled={disabled}
                value={draft?.bankAcctNm ?? ""}
                onChange={(e) => onChange({ bankAcctNm: e.target.value })}
              />
            </div>
          </div>
        </div>

        <div className="board-detail__row">
          <div className="board-detail__label">수금방법</div>
          <div className="board-detail__value">
            <Select
              data={withValue(methodOptions, draft?.cltCd ?? "")}
              value={draft?.cltCd ?? ""}
              disabled={disabled}
              onChange={(cltCd) => onChange({ cltCd: cltCd || null })}
            />
          </div>
          <div className="board-detail__value collection-form__filler" aria-hidden />
        </div>

        <div className="board-detail__row collection-form__row--amounts">
          <div className="board-detail__label">총수금액</div>
          <div className="board-detail__value collection-form__amounts">
            <div className="collection-form__amount-box">
              <LockedAmount label="총수금액" value={draft ? draftTotal(draft) : null} />
            </div>
            <InlineField label="할인율">
              <span className="collection-form__rate">
                {/* 0~100, 소수 셋째 자리까지 (노션 7-2) — 그 밖의 입력은 받지 않는다 */}
                <input
                  className="board-detail__input"
                  inputMode="decimal"
                  aria-label="할인율"
                  disabled={disabled}
                  value={draft?.cltDcRt ?? ""}
                  onChange={(e) => {
                    const text = e.target.value.trim();
                    if (text === "" || (/^\d{0,3}(\.\d{0,3})?$/.test(text) && Number(text) <= 100)) {
                      onChange({ cltDcRt: text });
                    }
                  }}
                />
                <span className="collection-form__unit">%</span>
              </span>
            </InlineField>
            <InlineField label="할인액">
              <span className="collection-form__amount-box">
                <LockedAmount label="할인액" value={draft ? draftDiscount(draft) : null} />
              </span>
            </InlineField>
            <InlineField label="차손처리">
              <input
                type="checkbox"
                className="collection-form__checkbox"
                disabled={disabled}
                checked={draft?.lossFlg ?? false}
                onChange={(e) => onChange({ lossFlg: e.target.checked })}
              />
            </InlineField>
          </div>
        </div>

        <div className="board-detail__row board-detail__row--content">
          <div className="board-detail__label">비고</div>
          <div className="board-detail__value board-detail__value--content">
            <textarea
              className="board-detail__input collection-form__remark"
              aria-label="비고"
              disabled={disabled}
              value={draft?.bilRmk ?? ""}
              onChange={(e) => onChange({ bilRmk: e.target.value })}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
