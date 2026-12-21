import {
  Column,
  DataGrid,
  Paging,
  Scrolling,
  Selection,
} from "devextreme-react/data-grid";
import { useEffect } from "react";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader } from "@/shared";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import type { MrpMasterRow } from "../../model/types";

type MrpMasterListProps = {
  rows: MrpMasterRow[];
  loading?: boolean;
  selectedRowKey: string | null;
  onRowSelect: (row: MrpMasterRow) => void;
};

const leftCell = ({ value }: { value?: unknown }) => (
  <div className="custom-table-cell left">{String(value ?? "")}</div>
);

/**
 * 발주 마스터 정보 — 시안 6507:66927 (폭 360). 시안은 `발주번호` 한 칸이지만
 * 2026-11-02 PPT 가 `매입처` 를 더했다 — 구매발주등록 마스터와 같은 순서
 * (매입처 · 발주번호)
 */
export const MrpMasterList = ({
  rows,
  loading = false,
  selectedRowKey,
  onRowSelect,
}: MrpMasterListProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (loading) grid.beginCustomLoading("로딩 중...");
    else grid.endCustomLoading();
    return () => grid.endCustomLoading();
  }, [gridRef, loading]);

  // 저장한 발주를 고르고 그 행까지 굴린다 — 구매발주등록과 같다
  const { focusRow, onContentReady } = useGridRowFocus(gridRef);
  useEffect(() => {
    if (selectedRowKey) focusRow(selectedRowKey);
  }, [selectedRowKey, rows, focusRow]);

  return (
    <div className="mrp-list panel">
      <PanelHeader title="발주 마스터 정보" count={rows.length} />
      <div className="mrp-list__scroll">
        <DataGrid
          ref={gridRef}
          className="mrp-list__grid"
          height="100%"
          dataSource={rows}
          keyExpr="id"
          showBorders
          showRowLines
          showColumnLines
          allowColumnResizing
          onContentReady={onContentReady}
          selectedRowKeys={selectedRowKey ? [selectedRowKey] : []}
          onRowClick={(e) => {
            const row = e.data as MrpMasterRow | undefined;
            if (row?.id) onRowSelect(row);
          }}
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <Selection mode="single" />
          <Scrolling mode="standard" showScrollbar="always" useNative />
          <Paging enabled={false} />
          <Column
            dataField="purchaser"
            caption="매입처"
            alignment="center"
            minWidth={120}
            cellRender={leftCell}
          />
          {/* 발주번호 `PO261102-0001` 이 잘리지 않는 폭 — 매입처는 남은 폭 */}
          <Column
            dataField="orderNumber"
            caption="발주번호"
            alignment="center"
            width={150}
          />
        </DataGrid>
      </div>
    </div>
  );
};
