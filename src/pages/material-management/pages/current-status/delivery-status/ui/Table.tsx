import {
  DataGrid,
  Column,
  GroupPanel,
  Grouping,
} from "devextreme-react/data-grid";
import { useEffect, useMemo } from "react";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import { useOutHistoryQuery } from "../api";
import { mapOutHistoryToRow } from "../model/map";
import type { DeliveryStatusRow } from "../model/types";

/** 검색어는 화면에서 거른다 — API 는 코드만 받는다 */
function rowMatchesSearch(row: DeliveryStatusRow, term: string): boolean {
  if (!term) return true;
  return [
    row.correspondent,
    row.storage,
    row.acceptenceType,
    row.shipmentNumber,
    row.productNumber,
    row.productName,
    row.deliveryNote,
  ]
    .join(" ")
    .toLowerCase()
    .includes(term);
}

type DeliveryStatusTableProps = {
  fmDt: string;
  toDt: string;
  /** 조회단에서 고른 수불유형 — 비우면 전체 */
  inaudCd: string;
  searchText: string;
};

export const DeliveryStatusTable: React.FC<DeliveryStatusTableProps> = ({
  fmDt,
  toDt,
  inaudCd,
  searchText,
}) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const listQuery = useOutHistoryQuery({
    fmDt,
    toDt,
    inaudCd: inaudCd || undefined,
  });

  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    return (listQuery.data ?? [])
      .map(mapOutHistoryToRow)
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
      <PanelHeader title="출고현황 목록" count={rows.length} />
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
            minWidth={120}
          />
          <Column
            caption="수불유형"
            dataField="acceptenceType"
            alignment="center"
            minWidth={130}
          />
          <Column
            caption="출고일자"
            dataField="deliveryDate"
            alignment="center"
            minWidth={130}
          />
          <Column
            caption="출고번호"
            dataField="shipmentNumber"
            alignment="center"
            minWidth={130}
          />
          <Column
            caption="품번"
            dataField="productNumber"
            alignment="center"
            cellRender={({ value }) => (
              <div className="custom-table-cell">{value}</div>
            )}
            minWidth={100}
          />
          <Column
            caption="품명"
            dataField="productName"
            alignment="center"
            minWidth={100}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="규격"
            dataField="standard"
            alignment="center"
            minWidth={100}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="수량"
            dataField="quantity"
            minWidth={100}
            {...numberColumn("quantity")}
          />
          <Column
            caption="단위"
            dataField="unit"
            alignment="center"
            width={80}
          />
          <Column
            caption="출고비고"
            dataField="deliveryNote"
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
