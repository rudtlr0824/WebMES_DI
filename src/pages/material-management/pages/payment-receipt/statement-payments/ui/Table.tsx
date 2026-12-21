import { useMemo } from "react";
import { DataGrid, Column } from "devextreme-react/data-grid";
import { statementPaymentsData } from "../model/mock";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";

type StatementPaymentsTableProps = {
  /** 조회단 `검색` — 화면에서 거른다. 비우면 원래 목록 */
  searchText?: string;
};

export const StatementPaymentsTable = ({
  searchText = "",
}: StatementPaymentsTableProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    if (!term) return statementPaymentsData;
    return statementPaymentsData.filter((row) =>
      [row.division, row.productNumber, row.productName, row.standard]
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [searchText]);

  return (
    <div className="panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      <PanelHeader
        title="수불명세서 목록"
        count={rows.length}
      />
      <div className="table-wrapper">
        <DataGrid
          height="100%"
          ref={gridRef}
          keyExpr={"division"}
          dataSource={rows}
          showBorders
          showColumnHeaders
          showColumnLines
          showRowLines
          allowColumnResizing
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <Column
            caption="구분"
            dataField="division"
            alignment="center"
            width={120}
          />
          <Column caption="품번" dataField="productNumber" alignment="center" />
          <Column
            caption="품명"
            dataField="productName"
            alignment="center"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="규격"
            dataField="standard"
            alignment="center"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="전월이월"
            dataField="previousMonth"
            {...numberColumn("quantity")}
          />
          {/* 머리글은 띄어쓰기 없이 (옛 시안은 `당기입고⏎수량` 두 줄) */}
          <Column
            caption="당기입고수량"
            dataField="stockQuantity"
            {...numberColumn("quantity")}
          />
          <Column
            caption="당기출고수량"
            dataField="shippedQuantity"
            {...numberColumn("quantity")}
          />
          <Column
            caption="당월재고수량"
            dataField="inventoryQuantity"
            {...numberColumn("quantity")}
          />
        </DataGrid>
      </div>
    </div>
  );
};
