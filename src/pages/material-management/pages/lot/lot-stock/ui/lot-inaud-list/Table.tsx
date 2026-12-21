import {
  DataGrid,
  Column,
  Paging,
  Scrolling,
} from "devextreme-react/data-grid";
import { useEffect, useMemo } from "react";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import { useLotStockDetailQuery } from "../../api";
import { mapLotInaud } from "../../model/map";

type LotInaudListProps = {
  /** 마스터에서 고른 품목코드 */
  itemCode: string | null;
  /** `LOT 목록` 에서 고른 LOT 번호 */
  lotNo: string | null;
};

/**
 * 디테일 2 — LOT 수불내역 (시안 6718:70043).
 * 고른 LOT 의 날짜별 입·출고와 남은 재고다. 시안에 이 목록은 그룹 패널이 없다.
 */
export const LotInaudList: React.FC<LotInaudListProps> = ({
  itemCode,
  lotNo,
}) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  const listQuery = useLotStockDetailQuery(itemCode, lotNo);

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
    () => (listQuery.data ?? []).map(mapLotInaud),
    [listQuery.data],
  );

  return (
    <div className="lot-stock__inaud-list panel">
      <PanelHeader
        title="LOT 수불내역"
        count={rows.length}
        // 돋보기를 누르면 헤더에 검색칸이 열리고 이 표를 바로 거른다 (searchByText)
        onSearch={() => {}}
      />
      {/* 품목만 골랐을 때와 LOT 까지 골랐을 때를 나눠 안내한다 */}
      {/* 고른 행이 없어 비어 있는 동안 빈 목록 아이콘을 ＋ 로 (overrides.scss) */}
      <div
        className={`table-wrapper${!itemCode || !lotNo ? " grid-awaiting-select" : ""}`}
      >
        <DataGrid
          height="100%"
          ref={gridRef}
          keyExpr={"id"}
          dataSource={rows}
          noDataText={
            !itemCode
              ? "목록에서 항목을 선택해 주세요."
              : !lotNo
                ? "LOT 목록에서 LOT 을 선택해 주세요."
                : undefined
          }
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
          <Column
            caption="일자"
            dataField="inaudDate"
            alignment="center"
            minWidth={110}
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
            caption="재고수량"
            dataField="stockQuantity"
            minWidth={100}
            {...numberColumn("quantity")}
          />
          <Column
            caption="거래처"
            dataField="customer"
            alignment="center"
            minWidth={140}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
        </DataGrid>
      </div>
    </div>
  );
};
