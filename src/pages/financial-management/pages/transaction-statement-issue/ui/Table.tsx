import { useEffect } from "react";
import {
  DataGrid,
  Column,
  Selection,
  Paging,
  Scrolling,
} from "devextreme-react/data-grid";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import type { TradeStatementRow } from "../model/map";

export type TransactionStatementTableProps = {
  rows: TradeStatementRow[];
  /** 목록을 받아 오는 중 — 표에 로딩 표시 */
  isFetching?: boolean;
  /** 체크박스 선택 여부 — 리본의 "거래명세서 발행" 활성화 조건 */
  onSelectionChange?: (hasSelection: boolean) => void;
};

/** 거래명세서 목록 — `GET /sal/trd/stmt/list` 의 판매출고 상세, 한 줄 = 출고번호 + 출고순번 */
export const TransactionStatementTable = ({
  rows,
  isFetching = false,
  onSelectionChange,
}: TransactionStatementTableProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (isFetching) grid.beginCustomLoading("로딩 중...");
    else grid.endCustomLoading();
    return () => grid.endCustomLoading();
  }, [gridRef, isFetching]);

  return (
    <div className="panel">
      {/* 리스트 헤더 — 마스터 리스트라 인쇄만
          (유진선 2026-08-05: 마스터 = 제목 | 전체 N건 + 인쇄) */}
      <PanelHeader title="거래명세서 목록" count={rows.length} />
      <div className="table-wrapper">
        <DataGrid
          // 높이를 준다 — 없으면 행 높이만큼만 차지해 가로 스크롤바가 마지막 행 밑에 붙었다 (비어 있을 때만 패널을 채웠다)
          height="100%"
          ref={gridRef}
          dataSource={rows}
          keyExpr="id"
          showBorders
          showRowLines
          showColumnLines
          allowColumnResizing
          onContextMenuPreparing={handleContextMenuPreparing}
          onSelectionChanged={(e) =>
            onSelectionChange?.(e.selectedRowKeys.length > 0)
          }
        >
          {/* 체크는 체크박스 칸을 눌렀을 때만 — "onClick"(기본) 이면 다른 칸을 눌러도 체크가
              바뀌고, 한 줄만 고른 동안에는 나머지 줄의 체크박스가 숨었다 (#687 과 같은 방식) */}
          <Selection mode="multiple" showCheckBoxesMode="always" />
          {/* 페이지네이션 없이 목록 안에서 스크롤 ([1002] 로그인현황과 동일) */}
          <Scrolling
            mode="standard"
            showScrollbar="always"
            useNative={true}
            preloadEnabled
          />
          <Paging enabled={false} />
          {/* 시안 [1201] 6207:63089 — 선택 60 · 순번 60 · 비고 200, 나머지 열세 칸은 같은 폭.
              예전에는 columnAutoWidth + 최소폭 180/120 이라 표가 2457 로 늘어 가로 스크롤이 생겼다 */}
          <Column type="selection" width={60} />
          <Column
            caption="순번"
            dataField="turn"
            alignment="center"
            width={60}
          />
          <Column
            caption="출고번호"
            dataField="shipmentNumber"
            alignment="center"
          />
          <Column
            caption="수주번호"
            dataField="orderNumber"
            alignment="center"
          />
          <Column
            caption="수주일자"
            dataField="orderDate"
            alignment="center"
          />
          <Column
            caption="출고일자"
            dataField="deliveryDate"
            alignment="center"
          />
          <Column
            caption="거래처"
            dataField="correspondent"
            alignment="center"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="품번"
            dataField="productNumber"
            alignment="center"
          />
          <Column
            caption="품명"
            dataField="productName"
            alignment="center"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="수주수량"
            dataField="orderQuantity"
            {...numberColumn("quantity")}
          />
          <Column
            caption="출고수량"
            dataField="shippingQuantity"
            {...numberColumn("quantity")}
          />
          <Column
            caption="단가"
            dataField="unitPrice"
            {...numberColumn("price")}
          />
          <Column
            caption="공급가"
            dataField="supplyPrice"
            {...numberColumn("amount")}
          />
          <Column
            caption="부가세"
            dataField="surtax"
            {...numberColumn("amount")}
          />
          <Column
            caption="합계"
            dataField="total"
            {...numberColumn("amount")}
          />
          <Column
            caption="비고"
            dataField="note"
            alignment="center"
            width={200}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
        </DataGrid>
      </div>
    </div>
  );
};
