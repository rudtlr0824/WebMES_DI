import { useEffect, useRef } from "react";
import {
  DataGrid,
  Column,
  Selection,
} from "devextreme-react/data-grid";
import { PanelHeader, numberColumn } from "@/shared";
import { useExportAsDocs } from "@/features/export-docs";
import type { OrderListRow } from "../../model/types";
import "./styles.scss";

export type OrderListProps = {
  rows: OrderListRow[];
  loading?: boolean;
  /** 체크한 행 — 리본의 "소요량 계산" 활성화 조건이자 계산 요청 대상 */
  onSelectionChange?: (rows: OrderListRow[]) => void;
  /** 목록이 비었을 때 문구 — 수주번호를 아직 고르지 않았을 때 안내한다 */
  emptyText?: string;
  /**
   * 처음 그릴 때 체크해 둘 행 — 다른 탭에 갔다 돌아왔을 때 전에 체크한 행.
   * 그리드 선택은 deferred 라 `selectedRowKeys` 로는 안 되고 `selectRows` 로 건다.
   */
  restoreSelectedKeys?: string[];
};

export const OrderList = ({
  rows,
  loading,
  onSelectionChange,
  emptyText,
  restoreSelectedKeys,
}: OrderListProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  // 되살리기는 화면을 연 뒤 한 번만 — 처음 받은 키를 들고 있다가 행이 그려지면 건다
  const pendingRestore = useRef(restoreSelectedKeys ?? []);

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (loading) {
      grid.beginCustomLoading("로딩 중...");
    } else {
      grid.endCustomLoading();
    }
    return () => grid.endCustomLoading();
  }, [gridRef, loading]);

  return (
    <div className="order-list__wrapper panel">
      {/* 마스터 리스트라 헤더에 인쇄만 둔다 (UI GUIDE 04. List, 시안 6207:62997) */}
      <PanelHeader title="수주 목록" count={rows.length} />

      {/* 안내 문구(emptyText)가 뜨는 동안 빈 목록 아이콘을 ＋ 로 (overrides.scss) */}
      <div
        className={`order-list__table-wrapper${emptyText ? " grid-awaiting-select" : ""}`}
      >
        <DataGrid
          className="order-list__table"
          ref={gridRef}
          // 행이 많아도 패널 밖으로 넘치지 않고 그리드 안에서 스크롤한다
          height="100%"
          dataSource={rows}
          keyExpr="id"
          showBorders
          showRowLines
          showColumnLines
          allowColumnResizing
          // 넘기지 않으면 기본 문구("데이터가 없습니다.")
          {...(emptyText ? { noDataText: emptyText } : {})}
          onContextMenuPreparing={handleContextMenuPreparing}
          onContentReady={(e) => {
            const keys = pendingRestore.current;
            if (keys.length === 0 || rows.length === 0) return;
            pendingRestore.current = [];
            const present = keys.filter((key) =>
              rows.some((row) => row.id === key),
            );
            if (present.length > 0) void e.component.selectRows(present, false);
          }}
          onSelectionChanged={(e) => {
            // deferred 선택이라 getSelectedRowsData 가 Promise 를 돌려준다
            void Promise.resolve(e.component.getSelectedRowsData()).then(
              (selected) => onSelectionChange?.(selected as OrderListRow[]),
            );
          }}
        >
          {/* 체크는 체크박스로 — `onClick`(기본값)이면 다른 칸을 누르면 그 행만 남기고
              체크가 풀렸다 (검수3 #83). 자재청구 불출(#50)과 같은 `always` */}
          <Selection
            deferred={true}
            mode="multiple"
            sensitivity="accent"
            showCheckBoxesMode="always"
          />
          {/* 폭 (시안 [1502] 6207:62820): 선택 80 · 순번 80, 나머지 6 개는 남은 폭을 똑같이 */}
          <Column type="selection" width={80} />
          <Column
            dataField="turn"
            caption="순번"
            alignment="center"
            width={80}
            headerCellRender={({ column }) => (
              <div className="custom-table-header">{column.caption}</div>
            )}
            cellRender={({ value }) => (
              <div className="custom-table-cell">{value}</div>
            )}
          />
          <Column
            dataField="orderNumber"
            caption="수주번호"
            alignment="center"
            headerCellRender={({ column }) => (
              <div className="custom-table-header">{column.caption}</div>
            )}
            cellRender={({ value }) => (
              <div className="custom-table-cell">{value}</div>
            )}
          />
          <Column
            dataField="orderRecipient"
            caption="수주처"
            alignment="left"
            headerCellRender={({ column }) => (
              <div className="custom-table-header">{column.caption}</div>
            )}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="productNumber"
            caption="품번"
            alignment="center"
            headerCellRender={({ column }) => (
              <div className="custom-table-header">{column.caption}</div>
            )}
            cellRender={({ value }) => (
              <div className="custom-table-cell">{value}</div>
            )}
          />
          <Column
            dataField="productName"
            caption="품명"
            alignment="left"
            headerCellRender={({ column }) => (
              <div className="custom-table-header">{column.caption}</div>
            )}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="standard"
            caption="규격"
            alignment="left"
            headerCellRender={({ column }) => (
              <div className="custom-table-header">{column.caption}</div>
            )}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="quantity"
            caption="수량"
            {...numberColumn("quantity")}
            headerCellRender={({ column }) => (
              <div className="custom-table-header">{column.caption}</div>
            )}
          />
        </DataGrid>
      </div>
    </div>
  );
};
