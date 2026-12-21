import {
  DataGrid,
  Column,
  GroupPanel,
  Grouping,
  Summary,
  TotalItem,
  Paging,
  Scrolling,
} from "devextreme-react/data-grid";
import { useEffect, useMemo } from "react";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import { useMonthClosingListQuery } from "../../api";
import { mapClosingRow } from "../../model/map";
import type { ClosingRow } from "../../model/types";

/** 검색어는 화면에서 거른다 — 목록 API 에 검색 파라미터가 없다 */
function matches(row: ClosingRow, term: string): boolean {
  if (!term) return true;
  return [row.category, row.productNumber, row.productName, row.standard]
    .join(" ")
    .toLowerCase()
    .includes(term);
}

type ClosingListProps = {
  /** `검색` 으로 확정된 마감년월 `YYYYMM` */
  fmDt: string;
  searchText: string;
};

/** 합계 줄도 표의 수량과 같은 쉼표 표기 */
const QUANTITY_FORMAT = numberColumn("quantity").format;

/**
 * 목록 (시안 6718:69747). 이 화면은 마스터·디테일이 없는 단일 리스트다.
 * 맨 아래 합계 줄은 시안에 있는 4개 수량 컬럼만 더한다.
 */
export const ClosingList: React.FC<ClosingListProps> = ({
  fmDt,
  searchText,
}) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  const listQuery = useMonthClosingListQuery(fmDt);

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
    return (listQuery.data ?? [])
      .map(mapClosingRow)
      .filter((r) => matches(r, term));
  }, [listQuery.data, searchText]);

  return (
    <div className="month-closing__list panel">
      {/* 시안의 리스트 헤더에는 제목 없이 건수만 있다 */}
      <PanelHeader title="" count={rows.length} showDivider={false} />
      <div className="table-wrapper">
        <DataGrid
          className="grid--grouping month-closing__grid"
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
              페이징이라 아래에 페이저가 붙는다 */}
          <Scrolling
            mode="standard"
            showScrollbar="always"
            useNative={true}
            preloadEnabled
          />
          <Paging enabled={false} />
          <GroupPanel visible />
          <Grouping contextMenuEnabled expandMode="rowClick" />
          <Column
            caption="분류"
            dataField="category"
            alignment="center"
            minWidth={110}
          />
          {/* 시안은 `일반코드` 였지만 김경식 2026-09-08 요청으로 `품번` 이다 */}
          <Column
            caption="품번"
            dataField="productNumber"
            alignment="center"
            minWidth={120}
          />
          <Column
            caption="품명"
            dataField="productName"
            alignment="center"
            minWidth={120}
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
          <Column
            caption="전월이월"
            dataField="carriedOver"
            minWidth={110}
            {...numberColumn("quantity")}
          />
          <Column
            caption="입고수량"
            dataField="inQuantity"
            minWidth={110}
            {...numberColumn("quantity")}
          />
          <Column
            caption="출고수량"
            dataField="outQuantity"
            minWidth={110}
            {...numberColumn("quantity")}
          />
          <Column
            caption="월말재고"
            dataField="closingStock"
            minWidth={110}
            {...numberColumn("quantity")}
          />
          {/* 시안 맨 아래 줄 — 수량 4개만 합계가 있고 앞 컬럼은 비어 있다 */}
          <Summary>
            <TotalItem
              column="carriedOver"
              summaryType="sum"
              displayFormat="{0}"
              valueFormat={QUANTITY_FORMAT}
            />
            <TotalItem
              column="inQuantity"
              summaryType="sum"
              displayFormat="{0}"
              valueFormat={QUANTITY_FORMAT}
            />
            <TotalItem
              column="outQuantity"
              summaryType="sum"
              displayFormat="{0}"
              valueFormat={QUANTITY_FORMAT}
            />
            <TotalItem
              column="closingStock"
              summaryType="sum"
              displayFormat="{0}"
              valueFormat={QUANTITY_FORMAT}
            />
          </Summary>
        </DataGrid>
      </div>
    </div>
  );
};
