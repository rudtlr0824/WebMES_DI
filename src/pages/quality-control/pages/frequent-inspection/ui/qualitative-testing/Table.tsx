import { useState, useEffect, useCallback, useMemo } from "react";
import { Column, DataGrid, LoadPanel } from "devextreme-react/data-grid";
import type { QltJajuDtl } from "@/entities/qlt-jaju/model/types";
import { CheckIcon, XIcon } from "@/shared/assets/images/icons";
import { INSP_ROW_KEY_EXPR, inspRowKey } from "../../model/row-key";
import "./styles.scss";

type ValKey = "val1" | "val2" | "val3" | "val4" | "val5";
type EditState = Record<string, Partial<Record<ValKey, "ok" | "ng" | null>>>;

const QUAL_FIELDS: (keyof Pick<
  QltJajuDtl,
  "okFlg" | "okFlg2" | "okFlg3" | "okFlg4" | "okFlg5"
>)[] = ["okFlg", "okFlg2", "okFlg3", "okFlg4", "okFlg5"];

const VAL_KEYS: ValKey[] = ["val1", "val2", "val3", "val4", "val5"];

/* VER.3 수정사항: 입력값1~5 필드만 수정 가능 — 헤더 뒤에 파란 * 표기 (ex. 입력값 1 *) */
const editableHeader = (caption: string) => () => (
  <span className="frequent-inspection-editable-header">
    {caption}
    <span className="frequent-inspection-editable-header__star">*</span>
  </span>
);

function getQualitativeJudgment(
  row: QltJajuDtl,
  editState: EditState,
): "Y" | "N" | "" {
  const rowState = editState[inspRowKey(row)];
  const values = QUAL_FIELDS.map((field, index) => {
    const valKey = `val${index + 1}` as ValKey;
    if (rowState && valKey in rowState) {
      const edited = rowState[valKey];
      return edited === "ok" ? "Y" : edited === "ng" ? "N" : "";
    }
    return row[field] ?? "";
  });

  if (values.some((value) => value === "N")) return "N";
  if (values.every((value) => value === "Y")) return "Y";
  return "";
}

function makeToggleCellRenderer(
  valKey: ValKey,
  okField: keyof QltJajuDtl,
  editState: EditState,
  onToggle: (rowKey: string, valKey: ValKey, type: "ok" | "ng") => void,
) {
  return ({ data }: { data: QltJajuDtl }) => {
    const rowState = data ? editState[inspRowKey(data)] : undefined;
    // OK/NG judgment is driven entirely by okFlg ("Y" → ✓, "N" → ✗).
    const selection: "ok" | "ng" | null =
      rowState && valKey in rowState
        ? (rowState[valKey] ?? null)
        : data?.[okField] === "Y"
        ? "ok"
        : data?.[okField] === "N"
        ? "ng"
        : null;
    /* VER.3 수정사항: 선택 전에는 흐리게(연한 배경), 선택하면 진하게 색 표현 */
    return (
      // 시안 6097:52340 — 160 칸을 80 씩 둘로 나눠 각 칸 가운데에 32 아이콘 (사이 48)
      <div className="qualitative-testing__bool-pair">
        <button
          type="button"
          aria-label="부적합"
          aria-pressed={selection === "ng"}
          onClick={() => data && onToggle(inspRowKey(data), valKey, "ng")}
          className="qualitative-testing__bool-btn"
        >
          <span
            className={`qualitative-testing__bool-chip qualitative-testing__bool-chip--fail ${selection === "ng" ? "qualitative-testing__bool-chip--selected" : ""}`}
          >
            <XIcon className="qualitative-testing__bool-icon qualitative-testing__bool-icon--fail" />
          </span>
        </button>
        <button
          type="button"
          aria-label="적합"
          aria-pressed={selection === "ok"}
          onClick={() => data && onToggle(inspRowKey(data), valKey, "ok")}
          className="qualitative-testing__bool-btn"
        >
          <span
            className={`qualitative-testing__bool-chip qualitative-testing__bool-chip--pass ${selection === "ok" ? "qualitative-testing__bool-chip--selected" : ""}`}
          >
            <CheckIcon className="qualitative-testing__bool-icon qualitative-testing__bool-icon--pass" />
          </span>
        </button>
      </div>
    );
  };
}

type Props = {
  rows: QltJajuDtl[];
  isLoading?: boolean;
  onStateChange?: (state: EditState) => void;
};

export const QualitativeTestingTable = ({ rows, isLoading = false, onStateChange }: Props) => {
  const [editState, setEditState] = useState<EditState>({});

  useEffect(() => {
    onStateChange?.(editState);
  }, [editState, onStateChange]);

  const handleToggle = useCallback((rowKey: string, valKey: ValKey, type: "ok" | "ng") => {
    setEditState((prev) => {
      const current = prev[rowKey]?.[valKey] ?? null;
      return {
        ...prev,
        [rowKey]: {
          ...prev[rowKey],
          [valKey]: current === type ? null : type,
        },
      };
    });
  }, []);

  const cellRenderers = useMemo(
    () => ({
      val1: makeToggleCellRenderer("val1", "okFlg", editState, handleToggle),
      val2: makeToggleCellRenderer("val2", "okFlg2", editState, handleToggle),
      val3: makeToggleCellRenderer("val3", "okFlg3", editState, handleToggle),
      val4: makeToggleCellRenderer("val4", "okFlg4", editState, handleToggle),
      val5: makeToggleCellRenderer("val5", "okFlg5", editState, handleToggle),
    }),
    [editState, handleToggle],
  );

  return (
    <div className="qualitative-testing">
      <div className="qualitative-testing__scroll table-wrapper">
        <DataGrid
          className="qualitative-testing__grid"
          dataSource={rows}
          keyExpr={INSP_ROW_KEY_EXPR}
          noDataText={isLoading ? "불러오는 중..." : "데이터가 없습니다."}
          showBorders
          showRowLines
          showColumnLines
          allowColumnResizing
          // 패널 아래까지 채우고 표 안에서 스크롤한다 (재공품 리스트와 같다)
          height="100%"
          onCellPrepared={(e) => {
            if (e.rowType !== "data" || !e.data) return;
            const name = e.column.name as ValKey | undefined;
            if (!name || !VAL_KEYS.includes(name)) return;
            const row = e.data as QltJajuDtl;
            const index = VAL_KEYS.indexOf(name);
            const original = row[QUAL_FIELDS[index]] ?? "";
            const edited = editState[inspRowKey(row)]?.[name];
            const resolved =
              edited === "ok" ? "Y" : edited === "ng" ? "N" : "";
            e.cellElement.classList.toggle(
              "cell-state--edited",
              name in (editState[inspRowKey(row)] ?? {}) && resolved !== original,
            );
          }}
        >
          <LoadPanel enabled={isLoading} showPane text="불러오는 중..." />
          {/* 폭은 시안(6097:52328)의 비율 — 1920 에서 측정항목명 300 · 입력값 160 · 판정 200,
              규격설명이 나머지 (시안은 입력값 4 칸, 화면은 데이터대로 5 칸). 예전에는 px 고정이라
              좁은 창(1512)에서 규격설명만 124 로 줄었다 (Design 수정사항 11-04 1쪽).
              측정항목명 값은 시안처럼 가운데 */}
          <Column
            dataField="inspN1stClssNm"
            caption="측정항목명"
            alignment="center"
            width="16%"
          />
          <Column
            dataField="inspN2ndClssNm"
            caption="규격설명"
            alignment="left"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />

          <Column
            name="val1"
            caption="입력값1"
            headerCellRender={editableHeader("입력값1")}
            alignment="center"
            width="9%"
            cssClass="qualitative-testing__toggle-cell"
            calculateCellValue={() => null}
            cellRender={cellRenderers.val1}
            allowSorting={false}
          />
          <Column
            name="val2"
            caption="입력값2"
            headerCellRender={editableHeader("입력값2")}
            alignment="center"
            width="9%"
            cssClass="qualitative-testing__toggle-cell"
            calculateCellValue={() => null}
            cellRender={cellRenderers.val2}
            allowSorting={false}
          />
          <Column
            name="val3"
            caption="입력값3"
            headerCellRender={editableHeader("입력값3")}
            alignment="center"
            width="9%"
            cssClass="qualitative-testing__toggle-cell"
            calculateCellValue={() => null}
            cellRender={cellRenderers.val3}
            allowSorting={false}
          />
          <Column
            name="val4"
            caption="입력값4"
            headerCellRender={editableHeader("입력값4")}
            alignment="center"
            width="9%"
            cssClass="qualitative-testing__toggle-cell"
            calculateCellValue={() => null}
            cellRender={cellRenderers.val4}
            allowSorting={false}
          />
          <Column
            name="val5"
            caption="입력값5"
            headerCellRender={editableHeader("입력값5")}
            alignment="center"
            width="9%"
            cssClass="qualitative-testing__toggle-cell"
            calculateCellValue={() => null}
            cellRender={cellRenderers.val5}
            allowSorting={false}
          />
          <Column
            caption="판정"
            alignment="center"
            width="11%"
            calculateCellValue={() => null}
            cellRender={({ data }: { data: QltJajuDtl }) => (
              <span className="qualitative-testing__judgment">
                {getQualitativeJudgment(data, editState)}
              </span>
            )}
            allowSorting={false}
          />
        </DataGrid>
      </div>
    </div>
  );
};
