import { DataGrid, Column } from "devextreme-react/data-grid";
import "@/shared/assets/styles/table.scss";
import type { SelectedItem } from "../../model/types";

type SelectedProductTableProps = {
  items: SelectedItem[];
  onItemChange: (id: number, field: "quantity" | "note", value: number | string) => void;
};

export const SelectedProductTable = ({ items, onItemChange }: SelectedProductTableProps) => {
  return (
    <div className="order-registry-popup__table-wrapper">
      <div className="order-registry-table__header">
        <div className="order-registry-table__info">
          <h4 className="order-registry-table__heading">대상 제품 조회</h4>
          <p className="order-registry-table__text">전체 {items.length} 건</p>
        </div>
      </div>
      <div className="table-wrapper">
        <DataGrid
          className="custom-table"
          dataSource={items}
          showBorders
          keyExpr="id"
          showRowLines
          showColumnLines
          allowColumnResizing
        >
          <Column dataField="rnl" caption="RNL" alignment="center" allowEditing={false} />
          <Column dataField="workInstructions" caption="작업지시여부" alignment="center" allowEditing={false} />
          <Column dataField="productNumber" caption="품번" alignment="center" allowEditing={false} />
          <Column
            dataField="productName"
            caption="품명"
            alignment="center"
            allowEditing={false}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="standard"
            caption="규격"
            alignment="center"
            allowEditing={false}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column dataField="majorCategory" caption="대분류" alignment="center" allowEditing={false} />
          <Column dataField="productGroup" caption="품목군" alignment="center" allowEditing={false} />
          <Column
            dataField="quantity"
            caption="수량"
            alignment="center"
            cellRender={({ data }: { data: SelectedItem }) => (
              <input
                type="number"
                style={{ width: "100%", border: "none", textAlign: "right", background: "transparent" }}
                value={data.quantity}
                min={1}
                onChange={(e) => onItemChange(data.id, "quantity", Number(e.target.value))}
              />
            )}
          />
          <Column dataField="unit" caption="단위" alignment="center" allowEditing={false} />
          <Column
            dataField="note"
            caption="비고"
            alignment="center"
            cellRender={({ data }: { data: SelectedItem }) => (
              <input
                type="text"
                style={{ width: "100%", border: "none", textAlign: "left", background: "transparent" }}
                value={data.note}
                onChange={(e) => onItemChange(data.id, "note", e.target.value)}
              />
            )}
          />
        </DataGrid>
      </div>
    </div>
  );
};
