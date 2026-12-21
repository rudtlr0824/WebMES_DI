import {
  DataGrid,
  Column,
  GroupPanel,
  Grouping,
  Paging,
  Scrolling,
} from "devextreme-react/data-grid";
import { useEffect, useMemo } from "react";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, SelectPrompt, numberColumn } from "@/shared";
import { useStockDtlListQuery } from "../../api";
import { mapInaud } from "../../model/map";

type InaudListProps = {
  /** 마스터에서 고른 품목코드. 없으면 안내 문구만 */
  itemCode: string | null;
  /** `조회` 로 확정된 창고 — 비어 있으면 전체 창고 */
  locCd: string;
  /** 조회 시작월 `YYYYMM` */
  fmDt: string;
};

/** 디테일 1 — 수불 목록 (시안 6564:66915) */
export const InaudList: React.FC<InaudListProps> = ({
  itemCode,
  locCd,
  fmDt,
}) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  const listQuery = useStockDtlListQuery(itemCode, locCd, fmDt);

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
    () => (listQuery.data ?? []).map(mapInaud),
    [listQuery.data],
  );

  return (
    <div className="current-stock__inaud-list panel panel--list">
      <PanelHeader
        title="수불 목록"
        count={rows.length}
        // 돋보기를 누르면 헤더에 검색칸이 열리고 이 표를 바로 거른다 (searchByText)
        onSearch={() => {}}
      />
      {!itemCode && <SelectPrompt />}
      {itemCode && (
        <div className="table-wrapper">
          <DataGrid
            className="grid--grouping"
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
            <GroupPanel visible />
            <Grouping contextMenuEnabled expandMode="rowClick" />
            {/* 시안 6564:66915 — 98 · 98 · 80 ×4 · 98 ×3 · 비고 200 (합 1010).
                머리글 필터 아이콘이 자리를 차지해(#508 도 visibility 라 자리는 남는다)
                4글자 머리글은 100, 2글자는 80 — 예전 110 · 90 은 합이 1110 이라
                1048 패널에서 가로 스크롤이 생겼다. 지금 합 1040 */}
            <Column
              caption="수불일자"
              dataField="inaudDate"
              alignment="center"
              minWidth={100}
            />
            <Column
              caption="수불유형"
              dataField="inaudType"
              alignment="center"
              minWidth={100}
            />
            <Column
              caption="전월이월"
              dataField="carriedOver"
              width={100}
              {...numberColumn("quantity")}
            />
            <Column
              caption="입고"
              dataField="inQuantity"
              width={80}
              {...numberColumn("quantity")}
            />
            <Column
              caption="출고"
              dataField="outQuantity"
              width={80}
              {...numberColumn("quantity")}
            />
            <Column
              caption="재고수량"
              dataField="stockQuantity"
              width={100}
              {...numberColumn("quantity")}
            />
            <Column
              caption="창고"
              dataField="warehouse"
              alignment="center"
              minWidth={90}
            />
            <Column
              caption="상대창고"
              dataField="counterWarehouse"
              alignment="center"
              minWidth={100}
            />
            <Column
              caption="거래처"
              dataField="customer"
              alignment="center"
              minWidth={90}
              cellRender={({ value }) => (
                <div className="custom-table-cell left">{value}</div>
              )}
            />
            <Column
              caption="비고"
              dataField="note"
              alignment="center"
              minWidth={200}
              cellRender={({ value }) => (
                <div className="custom-table-cell left">{value}</div>
              )}
            />
          </DataGrid>
        </div>
      )}
    </div>
  );
};
