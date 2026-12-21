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
import type { SupplierRow } from "../../model/types";

type SupplierListProps = {
  rows: SupplierRow[];
  loading?: boolean;
  /** 비었을 때 문구 — 수주번호를 고르지 않았으면 그 안내 */
  emptyText?: string;
  selectedKey: string | null;
  onSelect: (row: SupplierRow) => void;
};

const leftCell = ({ value }: { value?: unknown }) => (
  <div className="custom-table-cell left">{String(value ?? "")}</div>
);

/**
 * 매입처 목록 — 시안 6507:67060 (폭 360, 발주처 코드 152 · 발주처 명 168).
 * 노션 [1506]: 조회하면 발주 마스터 정보와 따로 받는 또 하나의 마스터이고,
 * 행을 고르면 오른쪽 소요량 목록이 그 매입처의 자재로 바뀐다
 */
export const SupplierList = ({
  rows,
  loading = false,
  emptyText,
  selectedKey,
  onSelect,
}: SupplierListProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (loading) grid.beginCustomLoading("로딩 중...");
    else grid.endCustomLoading();
    return () => grid.endCustomLoading();
  }, [gridRef, loading]);

  return (
    <div className="mrp-list panel">
      <PanelHeader title="매입처 목록" count={rows.length} onSearch={() => {}} />
      {/* 안내 문구(emptyText)가 뜨는 동안 빈 목록 아이콘을 ＋ 로 (overrides.scss) */}
      <div
        className={`mrp-list__scroll${emptyText ? " grid-awaiting-select" : ""}`}
      >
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
          noDataText={emptyText}
          selectedRowKeys={selectedKey ? [selectedKey] : []}
          onRowClick={(e) => {
            const row = e.data as SupplierRow | undefined;
            if (row?.id) onSelect(row);
          }}
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <Selection mode="single" />
          <Scrolling mode="standard" showScrollbar="always" useNative />
          <Paging enabled={false} />
          <Column
            dataField="code"
            caption="발주처 코드"
            alignment="center"
            width={152}
          />
          <Column
            dataField="name"
            caption="발주처 명"
            alignment="center"
            minWidth={120}
            cellRender={leftCell}
          />
        </DataGrid>
      </div>
    </div>
  );
};
