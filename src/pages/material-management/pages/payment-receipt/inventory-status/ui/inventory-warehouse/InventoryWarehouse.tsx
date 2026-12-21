import { DataGrid, Column } from "devextreme-react/data-grid";
import { inventoryWarehouseData } from "../../model/mock";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import "./styles.scss";

export const InventoryWarehouse = () => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  return (
    <div className="inventory-status__warehouse panel">
      {/* 리스트 헤더 — 디테일 리스트라 검색 + 인쇄 (유진선 2026-08-05 답변).
          돋보기를 누르면 헤더에 검색칸이 열리고 이 표를 바로 거른다 (searchByText) */}
      <PanelHeader
        title="창고별 재고"
        count={inventoryWarehouseData.length}
        onSearch={() => {}}
      />
      <div className="table-wrapper">
        <DataGrid
          height="100%"
          ref={gridRef}
          keyExpr={"storage"}
          dataSource={inventoryWarehouseData}
          showBorders
          showColumnHeaders
          showColumnLines
          showRowLines
          allowColumnResizing
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <Column caption="창고" dataField="storage" alignment="center" />
          <Column
            caption="현재고"
            dataField="currentStock"
            {...numberColumn("quantity")}
          />
        </DataGrid>
      </div>
    </div>
  );
};
