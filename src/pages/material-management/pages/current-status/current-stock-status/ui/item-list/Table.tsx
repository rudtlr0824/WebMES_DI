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
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import { PanelHeader, numberColumn } from "@/shared";
import { useStockListQuery } from "../../api";
import { mapItem } from "../../model/map";
import type { ItemRow } from "../../model/types";

/** 검색어는 화면에서 거른다 */
function matches(row: ItemRow, term: string): boolean {
  if (!term) return true;
  return [row.productNumber, row.productName, row.standard]
    .join(" ")
    .toLowerCase()
    .includes(term);
}

type ItemListProps = {
  /** `조회` 로 확정된 창고 — 비면 전체 */
  locCd: string;
  /** `조회` 로 확정된 품목분류 — 비면 전체 */
  itmGrpClssCd: string;
  /** `현 재고 0 포함` */
  includeZero: boolean;
  searchText: string;
  selectedRowKey: string | null;
  onRowSelect: (row: ItemRow | null) => void;
};

/**
 * 마스터 — 품목 목록 (시안 6564:66869).
 * 노션 [1617]: `조회` → 품목 목록, 행을 고르면 오른쪽 두 목록이 조회된다.
 */
export const ItemList: React.FC<ItemListProps> = ({
  locCd,
  itmGrpClssCd,
  includeZero,
  searchText,
  selectedRowKey,
  onRowSelect,
}) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  const listQuery = useStockListQuery({
    locCd: locCd || undefined,
    itmGrpClssCd: itmGrpClssCd || undefined,
    // 스펙: `N` 제외 / `Y` 포함
    chk: includeZero ? "Y" : "N",
  });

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

  // 검색어는 화면에서 거른다 — 목록 API 에 검색 파라미터가 없다
  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    return (listQuery.data ?? []).map(mapItem).filter((r) => matches(r, term));
  }, [listQuery.data, searchText]);
  // 들어오면 첫 품목을 골라 창고별 재고를 바로 보여 준다 (검수3 #69)
  useAutoSelectFirstRow(rows, Boolean(selectedRowKey), onRowSelect, gridRef);

  return (
    <div className="current-stock__item-list panel">
      <PanelHeader title="품목 목록" count={rows.length} />
      <div className="table-wrapper">
        <DataGrid
          className="grid--grouping"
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
              페이징이라 아래에 페이저가 붙는다. `현 재고 0 포함` 을 켜면
              48건이 와서 바로 드러났다 (2026-09-04) */}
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
          {/* 최소폭 합이 패널 기본 너비보다 넓으면 가로 스크롤이 생기면서
              맨 끝 `현 재고` 가 잘린다 — 마스터는 화면의 38% 라 580px 을 다
              받지 못했다 (2026-09-08). 남는 자리는 DevExtreme 이 알아서
              나눠 주므로 바닥값만 낮춘다 */}
          <Column caption="순번" dataField="turn" alignment="center" width={60} />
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
            minWidth={110}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          {/* 시안 6564:66691 — 현 재고 100 */}
          <Column
            caption="현 재고"
            dataField="currentStock"
            width={100}
            {...numberColumn("quantity")}
          />
        </DataGrid>
      </div>
    </div>
  );
};
