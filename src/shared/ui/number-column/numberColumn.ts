import type { IColumnProps } from "devextreme-react/data-grid";
import { formatNumber, numberPattern, type NumberKind } from "@/shared/utils";

type NumberColumnProps = Pick<
  IColumnProps,
  "dataType" | "alignment" | "cssClass" | "format" | "editorOptions"
>;

function createPreset(kind: NumberKind): NumberColumnProps {
  return {
    dataType: "number",
    // 컬럼은 가운데로 둔다 — `right` 로 두면 DevExtreme 가 머리글의 필터
    // 아이콘을 글자 왼쪽으로 옮겨 다른 컬럼과 어긋난다. 숫자 칸과 편집 중인
    // 입력 칸만 overrides.scss 의 `.number-column` 이 오른쪽으로 보낸다
    alignment: "center",
    cssClass: "number-column",
    // 표시: display-number.ts 의 규칙 그대로 (ko-KR 고정)
    format: (value: number | Date) => formatNumber(value, kind),
    // 입력 중에도 쉼표가 보이게 (15000 → 15,000)
    editorOptions: { format: numberPattern(kind) },
  };
}

/**
 * 모듈 상수로 한 번만 만든다 — 렌더마다 새 객체를 넘기면 DevExtreme 가
 * 컬럼을 다시 만들면서 열려 있던 편집기를 닫는다.
 */
const PRESETS: Record<NumberKind, NumberColumnProps> = {
  amount: createPreset("amount"),
  price: createPreset("price"),
  quantity: createPreset("quantity"),
};

/**
 * 수량·단가·금액 컬럼 공통 설정. 표기 규칙은 `shared/utils/display-number.ts`
 * 한 곳에서 정하므로, 거기를 고치면 이 설정을 쓰는 모든 그리드가 바뀐다.
 *
 * ```tsx
 * <Column dataField="amount" caption="금액" width={100} {...numberColumn("amount")} />
 * ```
 *
 * - 컴포넌트(`<NumberColumn>`)가 아니라 props 인 이유: DevExtreme 는 자기
 *   `<Column>` 자식만 읽고, 감싼 컴포넌트는 컬럼으로 보지 않는다.
 * - 모든 number 컬럼에 자동 적용하지 않는 이유: 순번·연도·코드도 number 라
 *   `2,026` 처럼 쉼표가 붙는다. 수량·단가·금액에만 직접 붙인다.
 */
export function numberColumn(kind: NumberKind): NumberColumnProps {
  return PRESETS[kind];
}
