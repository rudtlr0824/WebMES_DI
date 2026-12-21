import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
} from "react";
import {
  Column,
  DataGrid,
  Editing,
  Paging,
  Scrolling,
} from "devextreme-react/data-grid";
import type { ColumnEditCellTemplateData } from "devextreme/ui/data_grid";
import { useExportAsDocs } from "@/features/export-docs";
import { CodeSelectBox, PanelHeader, numberColumn, toCodeOption } from "@/shared";
import type { DefectLine } from "@/entities/qlt-tmp";
import type { CodeOption } from "../../model/draft";
import "@/shared/assets/styles/table.scss";
import "./styles.scss";

type DefectiveTableProps = {
  lines: DefectLine[];
  isFetching?: boolean;
  /** 목록에서 수입검사를 골랐는지 — 안 골랐으면 비어 있다 */
  hasInspection: boolean;
  selectedKey: string | null;
  onSelect: (key: string) => void;
  onLineChange: (key: string, patch: Partial<DefectLine>) => void;
  /** 불량코드 — 시스템 분류코드 Q-002 */
  codeOptions: CodeOption[];
};

export type DefectiveTableHandle = {
  /**
   * 열린 칸의 입력을 그리드에 넣고 저장해 `onLineChange` 까지 보낸다. 칸을 닫지 않고
   * 바로 리본 `저장` 을 누르면 입력값이 아직 그리드에 들어가지 않아 "불량수량은 0 보다
   * 커야 합니다." 가 나왔다 (Enter 를 친 뒤에만 저장됐다 — 검수3 2026-11-04)
   */
  flushEdits: () => Promise<void>;
};

/**
 * 불량 유형 — `GET /qlt/tmp/bad/list` (검사번호 · 순번 = 가입고 임시번호 · 순번).
 * 불량코드는 시스템 분류코드 Q-002(불량유형) 값이다. 리본 `행추가` 로 줄을 넣어 불량코드 ·
 * 불량수량을 고르고 `저장` 한다. 불량코드는 키라 저장된 줄은 수량만 고친다.
 * 경식님 10-28: 불량코드 칸은 BAD_CD(코드), 불량명 칸은 BAD_NM — 고르는 목록도 코드와 이름을
 * 나눈 두 칸으로 보이고, 저장 · 삭제에는 코드가 간다.
 */
export const DefectiveTable = forwardRef<
  DefectiveTableHandle,
  DefectiveTableProps
>(function DefectiveTable(
  {
    lines,
    isFetching = false,
    hasInspection,
    selectedKey,
    onSelect,
    onLineChange,
    codeOptions,
  },
  ref,
) {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  useImperativeHandle(
    ref,
    () => ({
      flushEdits: async () => {
        const grid = gridRef.current?.instance();
        if (!grid) return;
        // 편집기에서 포커스를 빼야 입력 중인 값이 change 로 그리드에 들어간다
        const active = document.activeElement;
        if (active instanceof HTMLElement && grid.element().contains(active)) {
          active.blur();
        }
        if (grid.hasEditData()) await grid.saveEditData();
      },
    }),
    [gridRef],
  );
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

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (isFetching) grid.beginCustomLoading("로딩 중...");
    else grid.endCustomLoading();
    return () => grid.endCustomLoading();
  }, [gridRef, isFetching]);

  return (
    <div className="defective-table panel">
      {/* 리스트 헤더 — 디테일 리스트: 제목 | 전체 N건 + 검색 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      <PanelHeader
        title="불량 유형"
        count={hasInspection ? lines.length : 0}
        // 돋보기를 누르면 헤더에 검색칸이 열리고 이 표를 바로 거른다 (searchByText)
        onSearch={() => {}}
      />
      <div className="table-wrapper">
        <DataGrid
          dataSource={hasInspection ? lines : []}
          keyExpr="key"
          ref={gridRef}
          height="100%"
          showBorders={true}
          width={"100%"}
          columnAutoWidth={false}
          showColumnLines
          showRowLines
          wordWrapEnabled={false}
          focusedRowEnabled
          focusedRowKey={selectedKey ?? undefined}
          onFocusedRowChanged={(e) => {
            const key = e.row?.data?.key;
            if (key && key !== selectedKey) onSelect(key);
          }}
          onEditingStart={(e) => {
            const line = e.data as DefectLine;
            if (e.column?.dataField === "badCd" && !line.isNew) e.cancel = true;
          }}
          onRowUpdating={(e) => {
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
            onLineChange(e.key as string, patch);
          }}
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <Editing mode="cell" allowUpdating />
          <Scrolling mode="standard" showScrollbar="always" useNative />
          <Paging enabled={false} />
          {/* 칸에는 코드(BAD_CD) — Q-002 는 코드가 이름과 같은 것이 많다 (BEAR · 표면공기 처럼 다른 것도 있다) */}
          <Column
            dataField="badCd"
            caption="불량코드"
            alignment="center"
            editCellRender={renderCodeEditor}
          />
          <Column
            dataField="badNm"
            caption="불량명"
            alignment="center"
            allowEditing={false}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="itmQty"
            caption="불량수량"
            {...numberColumn("quantity")}
          />
        </DataGrid>
      </div>
    </div>
  );
});
