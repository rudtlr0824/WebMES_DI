import {
  DataGrid,
  Column,
  Selection,
} from "devextreme-react/data-grid";
import { useEffect, useMemo } from "react";
import { useExportAsDocs } from "@/features/export-docs";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import { PanelHeader } from "@/shared";
import { useIgsMastListQuery } from "../../api";
import { mapMastItemToRow } from "../../model/map";
import type { OrdersListRow } from "../../model/types";
import "./styles.scss";

/** 검색어는 화면에서 거른다 — API 는 거래처코드만 받는다 */
function rowMatchesSearch(row: OrdersListRow, term: string): boolean {
  if (!term) return true;
  return [row.orderNumber, row.correspondent, row.orderDate, row.deliveryDate]
    .join(" ")
    .toLowerCase()
    .includes(term);
}

type OrdersListProps = {
  fmDt: string;
  toDt: string;
  /** 조회단에서 고른 거래처 — 비우면 전체 */
  coNo: string;
  searchText: string;
  selectedRowKey: string | null;
  onRowSelect: (row: OrdersListRow | null) => void;
};

/** 문서 2026.08.21: 마스터단은 수정할 수 있는 것이 없다 — 조회만 */
export const OrdersList: React.FC<OrdersListProps> = ({
  fmDt,
  toDt,
  coNo,
  searchText,
  selectedRowKey,
  onRowSelect,
}) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const listQuery = useIgsMastListQuery(fmDt, toDt, coNo);

  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    return (listQuery.data ?? [])
      .map(mapMastItemToRow)
      .filter((r) => rowMatchesSearch(r, term));
  }, [listQuery.data, searchText]);
  // 들어오면 첫 수주를 골라 출고 내역을 바로 보여 준다 (검수3 #69)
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
    <div className="orders-list panel">
      {/* VER.3 [1604]: 판매출고 내역은 리본으로 이동 */}
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      <PanelHeader title="수주 목록" count={rows.length} />
      <div className="orders-list__grid-wrapper">
        <DataGrid
          className="orders-list__grid"
          height="100%"
          ref={gridRef}
          keyExpr={"id"}
          dataSource={rows}
          showBorders
          showColumnLines
          showRowLines
          columnAutoWidth
          allowColumnResizing
          selectedRowKeys={selectedRowKey ? [selectedRowKey] : []}
          onRowClick={(e) => {
            const row = e.data as OrdersListRow;
            if (row?.id) onRowSelect(row);
          }}
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <Selection mode="single" />
          <Column
            caption="수주번호"
            dataField="orderNumber"
            alignment="center"
            minWidth={130}
          />
          <Column
            caption="거래처"
            dataField="correspondent"
            alignment="center"
            minWidth={130}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column caption="수주일자" dataField="orderDate" alignment="center" />
          <Column
            caption="납기확정일"
            dataField="deliveryDate"
            alignment="center"
          />
        </DataGrid>
      </div>
    </div>
  );
};
