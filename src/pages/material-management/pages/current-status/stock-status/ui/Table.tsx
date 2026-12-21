import {
  DataGrid,
  Column,
  GroupPanel,
  Grouping,
} from "devextreme-react/data-grid";
import { useEffect, useMemo } from "react";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import { useInHistoryQuery } from "../api";
import { mapInHistoryToRow } from "../model/map";
import type { StockStatusRow } from "../model/types";

/** 검색어는 화면에서 거른다 — API 는 코드만 받는다 */
function rowMatchesSearch(row: StockStatusRow, term: string): boolean {
  if (!term) return true;
  return [
    row.correspondent,
    row.storage,
    row.acceptenceType,
    row.stockNumber,
    row.productNumber,
    row.productName,
    row.receivingRemarks,
  ]
    .join(" ")
    .toLowerCase()
    .includes(term);
}

type StockStatusTableProps = {
  fmDt: string;
  toDt: string;
  /** 조회단에서 고른 수불유형 — 비우면 전체 */
  inaudCd: string;
  searchText: string;
};

export const StockStatusTable: React.FC<StockStatusTableProps> = ({
  fmDt,
  toDt,
  inaudCd,
  searchText,
}) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const listQuery = useInHistoryQuery({
    fmDt,
    toDt,
    inaudCd: inaudCd || undefined,
  });

  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    return (listQuery.data ?? [])
      .map(mapInHistoryToRow)
      .filter((r) => rowMatchesSearch(r, term));
  }, [listQuery.data, searchText]);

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

  return (
    <div className="panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄
          (유진선 2026-08-05: 남은 12개 화면에도 제목이 기본 포함) */}
      <PanelHeader title="입고현황 목록" count={rows.length} />
      <div className="table-wrapper">
        <DataGrid
          className="grid--grouping"
          ref={gridRef}
          height="100%"
          keyExpr={"id"}
          dataSource={rows}
          showBorders
          showColumnHeaders
          showColumnLines
          showRowLines
          allowColumnResizing
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          {/* 컬럼 그룹화 (2026-08-04 spec, [1002] 로그인현황과 동일) */}
          <GroupPanel visible />
          <Grouping contextMenuEnabled expandMode="rowClick" />
          {/* 최소 폭 합이 1720 이라 패널(1702)보다 넓어 가로 스크롤이 생기고, 품번·품명·
              규격(100)은 값이 잘렸다(105 · 106 · 111 필요). 2글자 머리글은 80, 4글자는
              100, 품번·품명·규격은 120 — 합 1580 이라 남는 폭은 고르게 나눠 갖는다 */}
          <Column
            caption="순번"
            dataField="turn"
            alignment="center"
            width={80}
          />
          <Column
            caption="거래처"
            dataField="correspondent"
            alignment="center"
            minWidth={130}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="창고"
            dataField="storage"
            alignment="center"
            minWidth={100}
          />
          <Column
            caption="수불유형"
            dataField="acceptenceType"
            alignment="center"
            minWidth={100}
          />
          <Column
            caption="입고일자"
            dataField="receiptDate"
            alignment="center"
            minWidth={100}
          />
          <Column
            caption="입고번호"
            dataField="stockNumber"
            alignment="center"
            minWidth={140}
          />
          <Column
            caption="분류"
            dataField="classification"
            alignment="center"
            minWidth={80}
          />
          <Column
            caption="대그룹"
            dataField="firstGroup"
            alignment="center"
            minWidth={100}
          />
          <Column
            caption="중그룹"
            dataField="secondGroup"
            alignment="center"
            minWidth={100}
          />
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
            minWidth={120}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="수량"
            dataField="quantity"
            minWidth={80}
            {...numberColumn("quantity")}
          />
          <Column
            caption="단위"
            dataField="unit"
            alignment="center"
            width={80}
          />
          <Column
            caption="입고비고"
            dataField="receivingRemarks"
            alignment="center"
            minWidth={110}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
        </DataGrid>
      </div>
    </div>
  );
};
