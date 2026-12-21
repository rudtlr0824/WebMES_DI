import {
  DataGrid,
  Column,
  GroupPanel,
  Grouping,
  Selection,
  Paging,
  Scrolling,
} from "devextreme-react/data-grid";
import { useEffect, useMemo } from "react";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import { usePreTrackProductListQuery } from "../../api";
import { mapWorkOrder } from "../../model/map";
import type { WorkOrderRow } from "../../model/types";

type WorkOrderListProps = {
  /** 마스터에서 고른 수주번호. 없으면 안내 문구만 */
  orderNo: string | null;
  selectedRowKey: string | null;
  onRowSelect: (row: WorkOrderRow) => void;
};

/**
 * 디테일 1 — 작업지시 목록 (시안 6718:70280).
 * 고른 수주에 연결된 작업지시다. 행을 고르면 그 작업지시가 쓴 `LOT 목록` 이 조회된다.
 */
export const WorkOrderList: React.FC<WorkOrderListProps> = ({
  orderNo,
  selectedRowKey,
  onRowSelect,
}) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  const listQuery = usePreTrackProductListQuery(orderNo);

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

  const rows = useMemo(
    () => (listQuery.data ?? []).map(mapWorkOrder),
    [listQuery.data],
  );

  return (
    <div className="lot-pre-track__work-order-list panel">
      <PanelHeader
        title="작업지시 목록"
        count={rows.length}
        // 돋보기를 누르면 헤더에 검색칸이 열리고 이 표를 바로 거른다 (searchByText)
        onSearch={() => {}}
      />
      {/* 고른 행이 없어 비어 있는 동안 빈 목록 아이콘을 ＋ 로 (overrides.scss) */}
      <div
        className={`table-wrapper${!orderNo ? " grid-awaiting-select" : ""}`}
      >
        <DataGrid
          className="grid--grouping"
          height="100%"
          ref={gridRef}
          keyExpr={"id"}
          dataSource={rows}
          noDataText={orderNo ? undefined : "목록에서 항목을 선택해 주세요."}
          selectedRowKeys={selectedRowKey ? [selectedRowKey] : []}
          onRowClick={(e) => {
            const row = e.data as WorkOrderRow;
            if (row?.id) onRowSelect(row);
          }}
          showBorders
          showColumnHeaders
          showColumnLines
          showRowLines
          allowColumnResizing
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <Scrolling
            mode="standard"
            showScrollbar="always"
            useNative={true}
            preloadEnabled
          />
          <Paging enabled={false} />
          <GroupPanel visible />
          <Grouping contextMenuEnabled expandMode="rowClick" />
          <Selection mode="single" />
          {/* 시안 6718:70076 — 비고 300, 나머지 여섯 칸 같은 폭(176.8, 순번 포함).
              예전 순번 90 고정 · 비고 216 */}
          <Column
            caption="작업지시번호"
            dataField="workOrderNo"
            alignment="center"
            minWidth={150}
          />
          {/* 필터 아이콘이 붙어 70px 에서는 머리글이 `순...` 으로 잘렸다 */}
          <Column
            caption="순번"
            dataField="turn"
            alignment="center"
            dataType="number"
            minWidth={80}
          />
          <Column
            caption="품목"
            dataField="itemCode"
            alignment="center"
            minWidth={110}
          />
          <Column
            caption="품명"
            dataField="itemName"
            alignment="center"
            minWidth={110}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="규격"
            dataField="standard"
            alignment="center"
            minWidth={90}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="수량"
            dataField="quantity"
            minWidth={90}
            {...numberColumn("quantity")}
          />
          <Column
            caption="비고"
            dataField="note"
            alignment="center"
            minWidth={300}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
        </DataGrid>
      </div>
    </div>
  );
};
