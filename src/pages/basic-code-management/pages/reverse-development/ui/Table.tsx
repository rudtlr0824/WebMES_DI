import "./styles.scss";
import type { Reverse } from "../model/types";
import { DataGrid, Column } from "devextreme-react/data-grid";
import { useEffect } from "react";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, SelectPrompt, numberColumn } from "@/shared";
import { useTabState } from "@/shared/hooks/useTabState";

type ReverseDevelopmentTableProps = {
  rows: Reverse[];
  loading?: boolean;
  /** 품목을 아직 고르지 않았다 — API 필수 조건이라 조회 자체를 못 한다 */
  hasItem?: boolean;
};

export const ReverseDevelopmentTable = ({
  rows,
  loading,
  hasItem = true,
}: ReverseDevelopmentTableProps) => {
  // 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10)
  const [selectedRow, setSelectedRow] = useTabState<string | null>("selectedRow", null);
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs(selectedRow);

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
    <div className="reverse-development__main-wrapper panel panel--list">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      <PanelHeader title="정전개/역전개 목록" count={rows.length} />
      {!hasItem && <SelectPrompt text="품목을 선택한 뒤 조회해 주세요." />}
      <div className="reverse-development__table-wrapper" hidden={!hasItem}>
        <DataGrid
          className="reverse-development__table"
          height="100%"
          ref={gridRef}
          dataSource={rows}
          showBorders
          keyExpr={"id"}
          showRowLines
          allowColumnResizing
          showColumnLines
          onContextMenuPreparing={handleContextMenuPreparing}
          selectedRowKeys={selectedRow ? [selectedRow] : []}
          onRowClick={(e) => setSelectedRow(String(e.data.id))}
        >
          {/* 칸 너비는 구버전 시안 [1107] 2505:131357 — 상위품번이 나머지 */}
          <Column
            dataField="order"
            caption="순번"
            alignment="center"
            cellRender={({ value }) => {
              return (
                <div>
                  <span>{value}</span>
                </div>
              );
            }}
            width={70}
          />
          <Column
            dataField="topPartNumber"
            caption="상위품번"
            alignment="center"
            // 구버전 시안처럼 왼쪽 — 품번 + 품명이 이어지는 긴 글자다
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="level"
            caption="LEVEL"
            alignment="center"
            width={120}
            cellRender={({ value }) => {
              return (
                <div>
                  <span>{value}</span>
                </div>
              );
            }}
          />
          <Column
            dataField="subPartNumber"
            caption="하위품번"
            alignment="center"
            width={200}
          />
          <Column
            dataField="subProductName"
            caption="하위품명"
            alignment="center"
            width={200}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="standard"
            caption="규격"
            alignment="center"
            width={200}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          {/* 수량 공통 규칙 — 쉼표, 칸 안 오른쪽 (numberColumn) */}
          <Column
            dataField="configQuantity"
            caption="구성수량"
            width={120}
            {...numberColumn("quantity")}
          />
          <Column
            dataField="totalQuantity"
            caption="총수량"
            width={120}
            {...numberColumn("quantity")}
          />
        </DataGrid>
      </div>
    </div>
  );
};
