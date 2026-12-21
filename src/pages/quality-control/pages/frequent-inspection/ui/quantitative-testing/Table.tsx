import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from "react";
import { Column, DataGrid, LoadPanel } from "devextreme-react/data-grid";
import type { QltJajuDtl } from "@/entities/qlt-jaju/model/types";
import { INSP_ROW_KEY_EXPR, inspRowKey } from "../../model/row-key";
import "./styles.scss";

type ValKey = "val1" | "val2" | "val3" | "val4" | "val5";
type CfmKey = "cfmFlg" | "cfmFlg2" | "cfmFlg3" | "cfmFlg4" | "cfmFlg5";
const VAL_TO_CFM: Record<ValKey, CfmKey> = {
  val1: "cfmFlg", val2: "cfmFlg2", val3: "cfmFlg3", val4: "cfmFlg4", val5: "cfmFlg5",
};
type EditState = Record<string, Partial<Record<ValKey | CfmKey, string | null>>>;

const CFM_FIELDS: CfmKey[] = [
  "cfmFlg",
  "cfmFlg2",
  "cfmFlg3",
  "cfmFlg4",
  "cfmFlg5",
];

const VALUE_FIELDS: (keyof Pick<
  QltJajuDtl,
  | "inspSelfVal"
  | "inspSelfVal2"
  | "inspSelfVal3"
  | "inspSelfVal4"
  | "inspSelfVal5"
>)[] = [
  "inspSelfVal",
  "inspSelfVal2",
  "inspSelfVal3",
  "inspSelfVal4",
  "inspSelfVal5",
];

const VAL_KEYS: ValKey[] = ["val1", "val2", "val3", "val4", "val5"];

/* VER.3 수정사항: 입력값1~5 필드만 수정 가능 — 헤더 뒤에 파란 * 표기 (ex. 입력값 1 *) */
const editableHeader = (caption: string) => () => (
  <span className="frequent-inspection-editable-header">
    {caption}
    <span className="frequent-inspection-editable-header__star">*</span>
  </span>
);

const LeftText = ({ value }: { value: string }) => (
  <div className="custom-table-cell left">{value}</div>
);

function judgeValue(
  value: string | null,
  upperLimit: string,
  lowerLimit: string,
): "Y" | "N" | "" {
  if (value == null || String(value).trim() === "") return "";

  const measured = Number(value);
  const upper = Number(upperLimit);
  const lower = Number(lowerLimit);
  if (![measured, upper, lower].every(Number.isFinite)) return "N";

  return measured >= lower && measured <= upper ? "Y" : "N";
}

function getQuantitativeJudgment(
  row: QltJajuDtl,
  editState: EditState,
): "Y" | "N" | "" {
  const rowState = editState[inspRowKey(row)];
  const values = CFM_FIELDS.map((cfmField, index) => {
    if (rowState && cfmField in rowState) {
      return rowState[cfmField] ?? "";
    }
    if (row[cfmField] === "Y" || row[cfmField] === "N") {
      return row[cfmField];
    }

    const valKey = `val${index + 1}` as ValKey;
    const value =
      rowState && valKey in rowState
        ? (rowState[valKey] ?? "")
        : row[VALUE_FIELDS[index]];
    return judgeValue(
      value,
      row.inspMaxVal,
      row.inspMinVal,
    );
  });

  if (values.some((value) => value === "N")) return "N";
  if (values.every((value) => value === "Y")) return "Y";
  return "";
}

/** 측정값 입력 중인 글자 — 숫자 · 소수점 넷째 자리까지 (서버 `0.0000`) */
const MEASURE_PATTERN = /^-?\d*(\.\d{0,4})?$/;

type EditContextValue = {
  editState: EditState;
  onChange: (row: QltJajuDtl, valKey: ValKey, value: string) => void;
};

/**
 * 고친 값은 context 로 칸에 건넨다. 예전에는 cellRender 를 렌더마다 새로 만들어
 * (`renderInputCell(...)`) 글자 하나를 칠 때마다 DevExtreme 가 칸을 다시 그렸고,
 * 입력칸이 새로 생기며 포커스를 잃어 첫 글자만 남았다 (2026-10-26 확인: `10.05` → `1`).
 * 이제 칸 렌더 함수는 모듈에 한 번만 만들고, 칸 안의 컴포넌트가 context 로 값을 읽는다
 */
const EditContext = createContext<EditContextValue>({
  editState: {},
  onChange: () => {},
});

/**
 * 입력값 칸 — `type="number"` 는 PC 언어에 따라 `0,0000` 처럼 쉼표로 보이고 화살표가 붙어
 * 글자 칸으로 받고 숫자 모양만 허용한다 ([1700] 수입검사 칸과 같다)
 */
const ValueInput = ({
  data,
  valKey,
  field,
}: {
  data: QltJajuDtl;
  valKey: ValKey;
  field: (typeof VALUE_FIELDS)[number];
}) => {
  const { editState, onChange } = useContext(EditContext);
  const ref = useRef<HTMLInputElement>(null);
  const rowState = editState[inspRowKey(data)];
  const touched = Boolean(rowState && valKey in rowState);
  const value = touched ? (rowState?.[valKey] ?? "") : (data[field] ?? "");
  const isEdited =
    touched && Number(rowState?.[valKey] ?? 0) !== Number(data[field] ?? 0);

  // 고친 칸 노랑 — 칸(td)을 다시 그리지 않으므로 칸 클래스는 여기서 바꾼다
  useLayoutEffect(() => {
    ref.current?.closest("td")?.classList.toggle("cell-state--edited", isEdited);
  }, [isEdited]);

  return (
    <input
      ref={ref}
      type="text"
      inputMode="decimal"
      aria-label={`${data.inspN1stClssNm ?? ""} ${valKey}`}
      value={value}
      onChange={(e) => {
        const next = e.target.value.trim();
        if (MEASURE_PATTERN.test(next)) onChange(data, valKey, next);
      }}
      className="quantitative-testing__value-input"
    />
  );
};

const JudgmentCell = ({ data }: { data: QltJajuDtl }) => {
  const { editState } = useContext(EditContext);
  return (
    <span className="quantitative-testing__judgment">
      {getQuantitativeJudgment(data, editState)}
    </span>
  );
};

/* 칸 렌더 함수는 한 번만 만든다 — 렌더마다 바뀌면 DevExtreme 가 칸을 다시 그린다 */
const VALUE_CELLS = Object.fromEntries(
  VAL_KEYS.map((valKey, index) => [
    valKey,
    ({ data }: { data: QltJajuDtl }) => (
      <ValueInput data={data} valKey={valKey} field={VALUE_FIELDS[index]} />
    ),
  ]),
) as Record<ValKey, (props: { data: QltJajuDtl }) => ReactElement>;

const VALUE_HEADERS = Object.fromEntries(
  VAL_KEYS.map((valKey, index) => [valKey, editableHeader(`입력값${index + 1}`)]),
) as Record<ValKey, () => ReactElement>;

const renderJudgment = ({ data }: { data: QltJajuDtl }) => <JudgmentCell data={data} />;
const noCellValue = () => null;

type Props = {
  rows: QltJajuDtl[];
  isLoading?: boolean;
  onStateChange?: (state: EditState) => void;
};

export const QuantitativeTestingTable = ({ rows, isLoading = false, onStateChange }: Props) => {
  const [editState, setEditState] = useState<EditState>({});

  useEffect(() => {
    onStateChange?.(editState);
  }, [editState, onStateChange]);

  const handleChange = useCallback((row: QltJajuDtl, valKey: ValKey, value: string) => {
    setEditState((prev) => {
      const cfmKey = VAL_TO_CFM[valKey];
      const cfmFlg =
        value === ""
          ? null
          : judgeValue(value, row.inspMaxVal, row.inspMinVal);
      const rowKey = inspRowKey(row);
      return {
        ...prev,
        [rowKey]: {
          ...prev[rowKey],
          [valKey]: value === "" ? null : value,
          [cfmKey]: cfmFlg,
        },
      };
    });
  }, []);

  const context = useMemo(
    () => ({ editState, onChange: handleChange }),
    [editState, handleChange],
  );

  return (
    <EditContext.Provider value={context}>
      <div className="quantitative-testing">
        <div className="quantitative-testing__scroll table-wrapper">
          <DataGrid
            className="quantitative-testing__grid"
            dataSource={rows}
            keyExpr={INSP_ROW_KEY_EXPR}
            noDataText={isLoading ? "불러오는 중..." : "데이터가 없습니다."}
            showBorders
            showRowLines
            showColumnLines
            allowColumnResizing
            // 패널 아래까지 채우고 표 안에서 스크롤한다 (재공품 리스트와 같다)
            height="100%"
          >
            <LoadPanel enabled={isLoading} showPane text="불러오는 중..." />
            {/* 폭은 비율로 — px 고정 합이 1360 이라 좁은 창(1512)에서 규격설명이 70 남짓으로
                줄었다 (Design 수정사항 11-04 1쪽). 측정항목명은 정성적 검사처럼 가운데 */}
            <Column
              dataField="inspOrdSeq"
              caption="순번"
              alignment="center"
              width="5%"
            />
            <Column
              dataField="inspN1stClssNm"
              caption="측정항목명"
              alignment="center"
              width="9%"
            />
            <Column
              dataField="inspN2ndClssNm"
              caption="규격설명"
              alignment="left"
              cellRender={LeftText}
            />
            <Column
              dataField="inspNoTolVal"
              caption="기준값"
              alignment="right"
              width="7%"
            />
            <Column
              dataField="inspMaxVal"
              caption="상한(+)"
              alignment="right"
              width="7%"
            />
            <Column
              dataField="inspMinVal"
              caption="하한(-)"
              alignment="right"
              width="7%"
            />
            <Column
              name="val1"
              alignment="center"
              width="7%"
              caption="입력값1"
              headerCellRender={VALUE_HEADERS.val1}
              cellRender={VALUE_CELLS.val1}
              allowSorting={false}
            />
            <Column
              name="val2"
              alignment="center"
              width="7%"
              caption="입력값2"
              headerCellRender={VALUE_HEADERS.val2}
              cellRender={VALUE_CELLS.val2}
              allowSorting={false}
            />
            <Column
              name="val3"
              alignment="center"
              width="7%"
              caption="입력값3"
              headerCellRender={VALUE_HEADERS.val3}
              cellRender={VALUE_CELLS.val3}
              allowSorting={false}
            />
            <Column
              name="val4"
              alignment="center"
              width="7%"
              caption="입력값4"
              headerCellRender={VALUE_HEADERS.val4}
              cellRender={VALUE_CELLS.val4}
              allowSorting={false}
            />
            <Column
              name="val5"
              alignment="center"
              width="7%"
              caption="입력값5"
              headerCellRender={VALUE_HEADERS.val5}
              cellRender={VALUE_CELLS.val5}
              allowSorting={false}
            />
            <Column
              caption="판정"
              alignment="center"
              width="8%"
              calculateCellValue={noCellValue}
              cellRender={renderJudgment}
              allowSorting={false}
            />
          </DataGrid>
        </div>
      </div>
    </EditContext.Provider>
  );
};
