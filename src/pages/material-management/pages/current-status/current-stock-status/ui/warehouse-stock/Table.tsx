import {
  DataGrid,
  Column,
  Paging,
  Scrolling,
} from "devextreme-react/data-grid";
import { useEffect, useMemo } from "react";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, SelectPrompt, numberColumn } from "@/shared";
import { useStockLocListQuery } from "../../api";
import { mapWarehouseStock } from "../../model/map";

type WarehouseStockProps = {
  /** 마스터에서 고른 품목코드. 없으면 안내 문구만 */
  itemCode: string | null;
};

/**
 * 디테일 2 — 창고별 재고현황 (시안 6564:66954).
 * 시안에는 이 목록에만 그룹 패널이 없다.
 */
export const WarehouseStock: React.FC<WarehouseStockProps> = ({ itemCode }) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  const listQuery = useStockLocListQuery(itemCode);

  // 처음 받을 때만 — 품목을 바꿀 때마다 띄우면 앞 품목의 행 위에서 깜빡인다
  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (listQuery.isLoading) {
      grid.beginCustomLoading("로딩 중...");
    } else {
      grid.endCustomLoading();
    }
    return () => grid.endCustomLoading();
  }, [gridRef, listQuery.isLoading]);

  const rows = useMemo(
    () => (listQuery.data ?? []).map(mapWarehouseStock),
    [listQuery.data],
  );

  return (
    <div className="current-stock__warehouse panel panel--list">
      <PanelHeader
        title="창고별 재고현황"
        count={rows.length}
        // 돋보기를 누르면 헤더에 검색칸이 열리고 이 표를 바로 거른다 (searchByText)
        onSearch={() => {}}
      />
      {!itemCode && <SelectPrompt />}
      {itemCode && (
        <div className="table-wrapper">
          <DataGrid
            height="100%"
            ref={gridRef}
            keyExpr={"id"}
            dataSource={rows}
            showBorders
            showColumnHeaders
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
            <Column
              caption="창고"
              dataField="warehouse"
              alignment="center"
              minWidth={200}
            />
            <Column
              caption="현재고"
              dataField="currentStock"
              minWidth={200}
              {...numberColumn("quantity")}
            />
          </DataGrid>
        </div>
      )}
    </div>
  );
};
