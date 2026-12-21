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
import { useBackTrackLotListQuery } from "../../api";
import { mapHeldLot } from "../../model/map";
import type { HeldLotRow } from "../../model/types";

type HeldLotListProps = {
  /** 마스터에서 고른 품목코드. 없으면 안내 문구만 */
  itemCode: string | null;
  selectedRowKey: string | null;
  onRowSelect: (row: HeldLotRow) => void;
};

/**
 * 디테일 1 — 보유 LOT 목록 (시안 6718:70548).
 * 고른 품목이 가진 LOT 별 입·출고와 재고다. LOT 을 고르면 `투입 LOT 목록` 이 조회된다.
 */
export const HeldLotList: React.FC<HeldLotListProps> = ({
  itemCode,
  selectedRowKey,
  onRowSelect,
}) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  const listQuery = useBackTrackLotListQuery(itemCode);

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
    () => (listQuery.data ?? []).map(mapHeldLot),
    [listQuery.data],
  );

  return (
    <div className="lot-back-track__held-lot panel">
      <PanelHeader
        title="보유 LOT 목록"
        count={rows.length}
        // 돋보기를 누르면 헤더에 검색칸이 열리고 이 표를 바로 거른다 (searchByText)
        onSearch={() => {}}
      />
      {/* 고른 행이 없어 비어 있는 동안 빈 목록 아이콘을 ＋ 로 (overrides.scss) */}
      <div
        className={`table-wrapper${!itemCode ? " grid-awaiting-select" : ""}`}
      >
        <DataGrid
          className="grid--grouping"
          height="100%"
          ref={gridRef}
          keyExpr={"id"}
          dataSource={rows}
          noDataText={itemCode ? undefined : "목록에서 항목을 선택해 주세요."}
          selectedRowKeys={selectedRowKey ? [selectedRowKey] : []}
          onRowClick={(e) => {
            const row = e.data as HeldLotRow;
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
          <Column
            caption="LOT-NO"
            dataField="lotNo"
            alignment="center"
            minWidth={140}
          />
          <Column
            caption="입고수량"
            dataField="inQuantity"
            minWidth={100}
            {...numberColumn("quantity")}
          />
          <Column
            caption="출고수량"
            dataField="outQuantity"
            minWidth={100}
            {...numberColumn("quantity")}
          />
          <Column
            caption="재고"
            dataField="stock"
            minWidth={100}
            {...numberColumn("quantity")}
          />
          <Column
            caption="입고일자"
            dataField="inDate"
            alignment="center"
            minWidth={110}
          />
        </DataGrid>
      </div>
    </div>
  );
};
