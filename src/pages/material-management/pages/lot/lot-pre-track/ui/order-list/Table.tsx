import {
  DataGrid,
  Column,
  Selection,
  Paging,
  Scrolling,
} from "devextreme-react/data-grid";
import { useEffect, useMemo } from "react";
import { useExportAsDocs } from "@/features/export-docs";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import { PanelHeader } from "@/shared";
import { usePreTrackOrdersQuery } from "../../api";
import { mapOrder } from "../../model/map";
import type { OrderRow } from "../../model/types";

/** 검색어는 화면에서 거른다 — 목록 API 에 검색 파라미터가 없다 */
function matches(row: OrderRow, term: string): boolean {
  if (!term) return true;
  return [row.orderNo, row.customer].join(" ").toLowerCase().includes(term);
}

type OrderListProps = {
  /** `검색` 으로 확정된 지시일자 `YYYYMMDD` */
  prodPlnDt: string;
  searchText: string;
  selectedRowKey: string | null;
  onRowSelect: (row: OrderRow) => void;
};

/**
 * 마스터 — 수주 목록 (시안 6718:70076).
 * 지시일자 이후의 LOT 정보에 연결된 수주다. 행을 고르면 `작업지시 목록` 이 조회된다.
 */
export const OrderList: React.FC<OrderListProps> = ({
  prodPlnDt,
  searchText,
  selectedRowKey,
  onRowSelect,
}) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  const listQuery = usePreTrackOrdersQuery(prodPlnDt);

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

  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    return (listQuery.data ?? []).map(mapOrder).filter((r) => matches(r, term));
  }, [listQuery.data, searchText]);
  // 들어오면 첫 주문을 골라 LOT 추적을 바로 보여 준다 (검수3 #69)
  useAutoSelectFirstRow(rows, Boolean(selectedRowKey), onRowSelect, gridRef);

  return (
    <div className="lot-pre-track__order-list panel">
      <PanelHeader title="수주 목록" count={rows.length} />
      <div className="table-wrapper">
        <DataGrid
          height="100%"
          ref={gridRef}
          keyExpr={"id"}
          dataSource={rows}
          selectedRowKeys={selectedRowKey ? [selectedRowKey] : []}
          onRowClick={(e) => {
            const row = e.data as OrderRow;
            if (row?.id) onRowSelect(row);
          }}
          showBorders
          showColumnLines
          showRowLines
          allowColumnResizing
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          {/* 페이저 없이 스크롤 — 선언이 없으면 DevExtreme 기본값이 20행
              페이징이라 아래에 페이저가 붙는다 */}
          <Scrolling
            mode="standard"
            showScrollbar="always"
            useNative={true}
            preloadEnabled
          />
          <Paging enabled={false} />
          <Selection mode="single" />
          {/* 시안에는 이 목록에만 그룹 패널이 없다 */}
          <Column
            caption="수주번호"
            dataField="orderNo"
            alignment="center"
            minWidth={130}
          />
          <Column
            caption="거래처"
            dataField="customer"
            alignment="center"
            minWidth={120}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
        </DataGrid>
      </div>
    </div>
  );
};
