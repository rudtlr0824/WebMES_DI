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
import { useBackTrackItemsQuery } from "../../api";
import { mapItem } from "../../model/map";
import type { ItemRow } from "../../model/types";

/** 검색어는 화면에서 거른다 — 목록 API 에 검색 파라미터가 없다 */
function matches(row: ItemRow, term: string): boolean {
  if (!term) return true;
  return [row.productNumber, row.productName, row.standard]
    .join(" ")
    .toLowerCase()
    .includes(term);
}

type ItemListProps = {
  searchText: string;
  selectedRowKey: string | null;
  onRowSelect: (row: ItemRow) => void;
};

/**
 * 마스터 — 품목 목록 (시안 6726:38566).
 * LOT 재고 이력이 있는 품목만 내려온다. 행을 고르면 `보유 LOT 목록` 이 조회된다.
 */
export const ItemList: React.FC<ItemListProps> = ({
  searchText,
  selectedRowKey,
  onRowSelect,
}) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  const listQuery = useBackTrackItemsQuery();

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
    return (listQuery.data ?? []).map(mapItem).filter((r) => matches(r, term));
  }, [listQuery.data, searchText]);
  // 들어오면 첫 품목을 골라 LOT 추적을 바로 보여 준다 (검수3 #69)
  useAutoSelectFirstRow(rows, Boolean(selectedRowKey), onRowSelect, gridRef);

  return (
    <div className="lot-back-track__item-list panel">
      <PanelHeader title="품목 목록" count={rows.length} />
      <div className="table-wrapper">
        <DataGrid
          height="100%"
          ref={gridRef}
          keyExpr={"id"}
          dataSource={rows}
          selectedRowKeys={selectedRowKey ? [selectedRowKey] : []}
          onRowClick={(e) => {
            const row = e.data as ItemRow;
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
            caption="품번"
            dataField="productNumber"
            alignment="center"
            minWidth={110}
          />
          <Column
            caption="품명"
            dataField="productName"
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
        </DataGrid>
      </div>
    </div>
  );
};
