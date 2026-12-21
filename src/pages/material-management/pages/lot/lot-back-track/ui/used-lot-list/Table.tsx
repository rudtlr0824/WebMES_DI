import {
  DataGrid,
  Column,
  Paging,
  Scrolling,
} from "devextreme-react/data-grid";
import { useEffect, useMemo } from "react";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import { useBackTrackUseListQuery } from "../../api";
import { mapUsedLot } from "../../model/map";

type UsedLotListProps = {
  /** 마스터에서 고른 품목코드 */
  itemCode: string | null;
  /** `보유 LOT 목록` 에서 고른 LOT 번호 */
  lotNo: string | null;
};

/**
 * 디테일 2 — 투입 LOT 목록 (시안 6718:70582).
 * 고른 LOT 이 어느 수주·작업지시에 들어갔는지, 즉 역추적의 결과다.
 * 시안에는 이 목록에만 그룹 패널이 없다.
 */
export const UsedLotList: React.FC<UsedLotListProps> = ({
  itemCode,
  lotNo,
}) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  const listQuery = useBackTrackUseListQuery(itemCode, lotNo);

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
    () => (listQuery.data ?? []).map(mapUsedLot),
    [listQuery.data],
  );

  return (
    <div className="lot-back-track__used-lot panel">
      <PanelHeader
        title="투입 LOT 목록"
        count={rows.length}
        // 돋보기를 누르면 헤더에 검색칸이 열리고 이 표를 바로 거른다 (searchByText)
        onSearch={() => {}}
      />
      {/* 품목만 골랐을 때와 LOT 까지 골랐을 때를 나눠 안내한다 —
          빈 표만 두면 무엇을 더 해야 하는지 알 수 없다 */}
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
                ? "보유 LOT 목록에서 LOT 을 선택해 주세요."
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
            caption="거래처"
            dataField="customer"
            alignment="center"
            minWidth={110}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="수주번호"
            dataField="orderNo"
            alignment="center"
            minWidth={120}
          />
          <Column
            caption="작업지시번호"
            dataField="workOrderNo"
            alignment="center"
            minWidth={130}
          />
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
          <Column
            caption="생산수량"
            dataField="productionQuantity"
            minWidth={100}
            {...numberColumn("quantity")}
          />
        </DataGrid>
      </div>
    </div>
  );
};
