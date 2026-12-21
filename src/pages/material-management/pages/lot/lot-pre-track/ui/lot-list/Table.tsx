import {
  DataGrid,
  Column,
  Paging,
  Scrolling,
} from "devextreme-react/data-grid";
import { useEffect, useMemo } from "react";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import { usePreTrackLotListQuery } from "../../api";
import { mapLot } from "../../model/map";

type LotListProps = {
  /** 마스터에서 수주를 골랐는지 */
  orderNo: string | null;
  /** `작업지시 목록` 에서 고른 행의 `ordNo`·`ordSeq` — 작업지시번호가 아니다 */
  ordNo: string | null;
  ordSeq: number | null;
};

/**
 * 디테일 2 — LOT 목록 (시안 6718:70316).
 * 고른 작업지시에 실제로 쓰인 LOT 이다. 시안에 이 목록은 그룹 패널이 없다.
 */
export const LotList: React.FC<LotListProps> = ({ orderNo, ordNo, ordSeq }) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  const listQuery = usePreTrackLotListQuery(ordNo, ordSeq);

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
    () => (listQuery.data ?? []).map(mapLot),
    [listQuery.data],
  );

  return (
    <div className="lot-pre-track__lot-list panel">
      <PanelHeader
        title="LOT 목록"
        count={rows.length}
        // 돋보기를 누르면 헤더에 검색칸이 열리고 이 표를 바로 거른다 (searchByText)
        onSearch={() => {}}
      />
      {/* 수주만 골랐을 때와 작업지시까지 골랐을 때를 나눠 안내한다 */}
      {/* 고른 행이 없어 비어 있는 동안 빈 목록 아이콘을 ＋ 로 (overrides.scss) */}
      <div
        className={`table-wrapper${!orderNo || !ordNo ? " grid-awaiting-select" : ""}`}
      >
        <DataGrid
          height="100%"
          ref={gridRef}
          keyExpr={"id"}
          dataSource={rows}
          noDataText={
            !orderNo
              ? "목록에서 항목을 선택해 주세요."
              : !ordNo
                ? "작업지시 목록에서 작업지시를 선택해 주세요."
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
            caption="출고일"
            dataField="outDate"
            alignment="center"
            minWidth={110}
          />
          <Column
            caption="LOT-NO"
            dataField="lotNo"
            alignment="center"
            minWidth={140}
          />
          <Column
            caption="입고일"
            dataField="inDate"
            alignment="center"
            minWidth={110}
          />
          <Column
            caption="불출수량"
            dataField="issuedQuantity"
            minWidth={100}
            {...numberColumn("quantity")}
          />
        </DataGrid>
      </div>
    </div>
  );
};
