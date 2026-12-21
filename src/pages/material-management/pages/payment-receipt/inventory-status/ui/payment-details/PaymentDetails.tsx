import { DataGrid, Column } from "devextreme-react/data-grid";
import { paymentDetailsData } from "../../model/mock";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import "./styles.scss";

export const PaymentDetails = () => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  return (
    <div className="inventory-status__inaud panel">
      {/* 리스트 헤더 — 디테일 리스트라 검색 + 인쇄 (유진선 2026-08-05 답변).
          돋보기를 누르면 헤더에 검색칸이 열리고 이 표를 바로 거른다 (searchByText) */}
      <PanelHeader
        title="수불내역"
        count={paymentDetailsData.length}
        onSearch={() => {}}
      />
      {/* 최소 폭 합이 1200 이라 패널(1183)보다 넓어 가로 스크롤이 생겼다 —
          2글자 머리글은 80, 날짜·4글자는 100 으로 줄였다 */}
      <div className="table-wrapper">
        <DataGrid
          height="100%"
          keyExpr={"store"}
          ref={gridRef}
          dataSource={paymentDetailsData}
          showBorders
          showColumnHeaders
          showColumnLines
          showRowLines
          allowColumnResizing
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <Column
            caption="수불일자"
            dataField="receiptDate"
            alignment="center"
            minWidth={100}
          />
          <Column
            caption="수불유형"
            dataField="acceptentceType"
            alignment="center"
            minWidth={100}
          />
          <Column
            caption="전월이월"
            dataField="previousMonth"
            minWidth={100}
            {...numberColumn("quantity")}
          />
          <Column
            caption="입고"
            dataField="store"
            minWidth={80}
            {...numberColumn("quantity")}
          />
          <Column
            caption="출고"
            dataField="delivery"
            minWidth={80}
            {...numberColumn("quantity")}
          />
          <Column
            caption="재고수량"
            dataField="stockQuantity"
            minWidth={100}
            {...numberColumn("quantity")}
          />
          <Column
            caption="창고"
            dataField="storage"
            alignment="center"
            minWidth={80}
          />
          <Column
            caption="거래처"
            dataField="correspondent"
            alignment="center"
            minWidth={120}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="비고"
            dataField="note"
            alignment="center"
            minWidth={150}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
        </DataGrid>
      </div>
    </div>
  );
};
