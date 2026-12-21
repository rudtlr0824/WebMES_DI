import {
  DataGrid,
  Column,
  Selection,
} from "devextreme-react/data-grid";
import { useEffect, useMemo } from "react";
import { useExportAsDocs } from "@/features/export-docs";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import { PanelHeader } from "@/shared";
import { useTmpMastListQuery } from "../../api";
import { mapMastItemToRow } from "../../model/map";
import type { PurchasersListRow } from "../../model/types";
import "./styles.scss";

/** 검색어는 화면에서 거른다 — API 는 기간만 받는다 */
function rowMatchesSearch(row: PurchasersListRow, term: string): boolean {
  if (!term) return true;
  return [row.purchaserCode, row.purchaserName]
    .join(" ")
    .toLowerCase()
    .includes(term);
}

type PurchasersListProps = {
  fmDt: string;
  toDt: string;
  searchText: string;
  selectedRowKey: string | null;
  onRowSelect: (row: PurchasersListRow | null) => void;
};

export const PurchasersList: React.FC<PurchasersListProps> = ({
  fmDt,
  toDt,
  searchText,
  selectedRowKey,
  onRowSelect,
}) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const listQuery = useTmpMastListQuery(fmDt, toDt);

  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    return (listQuery.data ?? [])
      .map(mapMastItemToRow)
      .filter((r) => rowMatchesSearch(r, term));
  }, [listQuery.data, searchText]);
  // 들어오면 첫 매입처를 골라 발주 정보를 바로 보여 준다 (검수3 #69)
  useAutoSelectFirstRow(rows, Boolean(selectedRowKey), onRowSelect, gridRef);

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (listQuery.isFetching) {
      grid.beginCustomLoading("로딩 중...");
    } else {
      grid.endCustomLoading();
    }
    return () => grid.endCustomLoading();
  }, [gridRef, listQuery.isFetching]);

  return (
    <div className="purchasers-list panel">
      {/* VER.3 [1600]: 가입고 내역은 리본으로 이동 (Figma 6227:67412) */}
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      <PanelHeader title="매입처 목록" count={rows.length} />
      <div className="purchasers-list__grid-wrapper">
        <DataGrid
          className="purchasers-list__grid"
          ref={gridRef}
          height="100%"
          width="100%"
          keyExpr={"id"}
          dataSource={rows}
          selectedRowKeys={selectedRowKey ? [selectedRowKey] : []}
          onRowClick={(e) => {
            const row = e.data as PurchasersListRow;
            if (row?.id) onRowSelect(row);
          }}
          showBorders
          showColumnLines
          showRowLines
          allowColumnResizing
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <Selection mode="single" />
          <Column
            caption="매입처 코드"
            dataField="purchaserCode"
            alignment="center"
            width="40%"
            cellRender={({ value }) => (
              <div className="custom-table-cell">{value}</div>
            )}
          />
          <Column
            caption="매입처명"
            dataField="purchaserName"
            alignment="center"
            width="60%"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
        </DataGrid>
      </div>
    </div>
  );
};
