import { useCallback, useEffect, useMemo } from "react";
import { Column, DataGrid, Editing } from "devextreme-react/data-grid";
import type {
  ColumnCellTemplateData,
  ColumnEditCellTemplateData,
  EditingStartEvent,
  FocusedRowChangedEvent,
  RowUpdatingEvent,
} from "devextreme/ui/data_grid";
import { CodeSelectBox, PanelHeader, SelectPrompt, numberColumn, toCodeOption } from "@/shared";
import { useExportAsDocs } from "@/features/export-docs";
import type { DefectLine } from "@/entities/qlt-tmp";
import "@/shared/assets/styles/table.scss";

type CodeOption = { label: string; value: string };

type DefectLinesTableProps = {
  lines: DefectLine[];
  isFetching?: boolean;
  /** 위 목록에서 건을 골랐는지 — 안 골랐으면 안내만 보인다 */
  hasSelection: boolean;
  /** 고르기 전 안내 — 위 목록 이름이 화면마다 다르다 */
  promptText?: string;
  selectedKey: string | null;
  onSelect: (key: string) => void;
  onLineChange: (key: string, patch: Partial<DefectLine>) => void;
  /** 불량코드 — 시스템 분류코드 Q-002 */
  codeOptions: CodeOption[];
};

const renderLeftCell = ({ value }: ColumnCellTemplateData<DefectLine>) => (
  <div className="custom-table-cell left">{value}</div>
);

/** 불량코드는 키라 저장된 줄은 수량만 고친다 */
const blockSavedCodeEditing = (e: EditingStartEvent<DefectLine, string>) => {
  if (e.column?.dataField === "badCd" && e.data && !e.data.isNew) e.cancel = true;
};

/**
 * VER.3 [1701] 불량유형 — 출하검사 목록 아래 디테일 리스트 (Figma 6220:59986).
 * 경식님 [Front] 수정사항 확인(26-10-28): [1700] 수입검사와 똑같이 — 고른 출하검사 건의
 * 불량유형을 `GET /qlt/tmp/bad/list` (구분 G) 로 보이고, 리본 `행추가` 로 줄을 넣어
 * 불량코드 · 불량수량을 고른다. 불량코드 칸은 BAD_CD, 불량명 칸은 BAD_NM.
 * 디테일 리스트라 헤더에 검색과 인쇄를 둔다 (UI GUIDE 04. List).
 * [1702] 계획생산 작업검사도 같은 표를 쓴다 (구분 E).
 */
export const DefectLinesTable = ({
  lines,
  isFetching = false,
  hasSelection,
  promptText = "출하검사 목록에서 항목을 선택해 주세요.",
  selectedKey,
  onSelect,
  onLineChange,
  codeOptions,
}: DefectLinesTableProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (isFetching) grid.beginCustomLoading("로딩 중...");
    else grid.endCustomLoading();
    return () => grid.endCustomLoading();
  }, [gridRef, isFetching]);

  const selectOptions = useMemo(
    () => codeOptions.map((o) => toCodeOption(o.value, o.label)),
    [codeOptions],
  );
  // 렌더마다 새로 만들면 DevExtreme 가 열린 편집기를 닫는다
  const renderCodeEditor = useCallback(
    (cell: ColumnEditCellTemplateData<DefectLine>) => (
      <CodeSelectBox
        data={selectOptions}
        value={String(cell.value ?? "")}
        onChange={(v) => {
          cell.setValue(v);
          cell.component.closeEditCell();
        }}
        closedDisplay="code"
        autoOpen
      />
    ),
    [selectOptions],
  );

  const handleFocusedRowChanged = useCallback(
    (e: FocusedRowChangedEvent<DefectLine, string>) => {
      const key = e.row?.data?.key;
      if (key && key !== selectedKey) onSelect(key);
    },
    [selectedKey, onSelect],
  );

  // 고른 코드의 이름 · 고친 수량을 줄에 옮긴다 (줄은 Page 가 들고 있다)
  const handleRowUpdating = useCallback(
    (e: RowUpdatingEvent<DefectLine, string>) => {
      const data = e.newData as Partial<DefectLine>;
      const patch: Partial<DefectLine> = {};
      if ("badCd" in data) {
        const code = String(data.badCd ?? "");
        patch.badCd = code;
        patch.badNm = codeOptions.find((o) => o.value === code)?.label ?? "";
      }
      if ("itmQty" in data) {
        const qty = Number(data.itmQty);
        patch.itmQty = Number.isFinite(qty) && qty > 0 ? qty : null;
      }
      onLineChange(e.key, patch);
    },
    [codeOptions, onLineChange],
  );

  return (
    <div className="defect-type panel">
      <PanelHeader
        title="불량유형"
        count={hasSelection ? lines.length : 0}
        // 돋보기를 누르면 헤더에 검색칸이 열리고 이 표를 바로 거른다 (searchByText)
        onSearch={() => {}}
      />
      {!hasSelection ? (
        <SelectPrompt text={promptText} />
      ) : (
        <div className="table-wrapper">
          <DataGrid
            ref={gridRef}
            dataSource={lines}
            keyExpr="key"
            showBorders
            showRowLines
            showColumnLines
            allowColumnResizing
            height="100%"
            focusedRowEnabled
            focusedRowKey={selectedKey ?? undefined}
            onFocusedRowChanged={handleFocusedRowChanged}
            onEditingStart={blockSavedCodeEditing}
            onRowUpdating={handleRowUpdating}
            onContextMenuPreparing={handleContextMenuPreparing}
          >
            <Editing mode="cell" allowUpdating />
            {/* 컬럼 폭은 VER.4 시안(7069:69825~69827) 그대로 — 세 칸 모두 332, 오른쪽은 비운다.
                예전에는 불량명이 나머지 폭(1300 남짓)을 다 써서 보기 어려웠다 (경식님 2026-11-02) */}
            <Column
              dataField="badCd"
              caption="불량코드"
              alignment="center"
              width={332}
              editCellRender={renderCodeEditor}
            />
            <Column
              dataField="badNm"
              caption="불량명"
              alignment="center"
              width={332}
              allowEditing={false}
              cellRender={renderLeftCell}
            />
            <Column
              dataField="itmQty"
              caption="불량수량"
              width={332}
              {...numberColumn("quantity")}
            />
            {/* 시안의 오른쪽 빈 칸(7501:82085) — 세 칸만 폭을 주면 DevExtreme 가 표 전체를 996 으로
                줄여 머리글 · 테두리가 패널 중간에서 끊긴다. 이 칸이 남은 폭을 채운다 */}
            <Column
              name="spacer"
              caption=""
              allowEditing={false}
              allowSorting={false}
              allowResizing={false}
              allowReordering={false}
              allowHeaderFiltering={false}
              allowGrouping={false}
              showInColumnChooser={false}
            />
          </DataGrid>
        </div>
      )}
    </div>
  );
};
