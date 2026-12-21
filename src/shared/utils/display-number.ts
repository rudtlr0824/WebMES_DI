/**
 * 화면에 보이는 숫자(수량·단가·금액)의 표기 규칙 — 앱 전체가 이 파일 하나를 따른다.
 * 규칙을 바꾸려면 아래 `NUMBER_RULES` 만 고치면 모든 화면에 함께 반영된다.
 *
 * 한국 표기 기준 (2026-10-09 협의):
 *   - 세 자리마다 쉼표: 123,456,789
 *   - 금액은 원 단위 정수, 수량·단가는 소수가 있을 때만 둘째 자리까지
 *   - 음수는 -1,234, 0 은 0, 값이 없으면 빈칸
 *
 * 언어는 `ko-KR` 로 고정한다. `toLocaleString()` 은 PC 언어를 따라가서
 * 러시아어·우즈베크어 PC 에서는 `123 456 789`(공백), 독일어 PC 에서는
 * `123.456.789` 로 보였다.
 */
export type NumberKind = "amount" | "price" | "quantity";

/** 종류별 최대 소수 자릿수 */
const NUMBER_RULES: Record<NumberKind, { fractionDigits: number }> = {
  /** 금액 — 서버도 정수(sl_itm_amt: integer)로 저장한다 */
  amount: { fractionDigits: 0 },
  /** 단가 */
  price: { fractionDigits: 2 },
  /** 수량 */
  quantity: { fractionDigits: 2 },
};

const LOCALE = "ko-KR";

const FORMATTERS = Object.fromEntries(
  Object.entries(NUMBER_RULES).map(([kind, rule]) => [
    kind,
    new Intl.NumberFormat(LOCALE, {
      minimumFractionDigits: 0,
      maximumFractionDigits: rule.fractionDigits,
    }),
  ]),
) as Record<NumberKind, Intl.NumberFormat>;

/**
 * 입력 칸(DevExtreme NumberBox)용 패턴 — 표시 규칙과 같은 자릿수.
 * 예: 금액 `#,##0`, 단가·수량 `#,##0.##`
 */
export function numberPattern(kind: NumberKind): string {
  const digits = NUMBER_RULES[kind].fractionDigits;
  return digits > 0 ? `#,##0.${"#".repeat(digits)}` : "#,##0";
}

/** 서버 값(숫자, "1,234" 같은 문자열, null)을 화면 표기로 바꾼다 */
export function formatNumber(value: unknown, kind: NumberKind): string {
  if (value === null || value === undefined || value === "") return "";
  const number =
    typeof value === "number" ? value : Number(String(value).replace(/,/g, ""));
  // 숫자가 아닌 값은 손대지 않는다 — 잘못 바꾸는 것보다 낫다
  if (!Number.isFinite(number)) return String(value);
  // -0 이 "-0" 으로 보이지 않게
  return FORMATTERS[kind].format(number === 0 ? 0 : number);
}
