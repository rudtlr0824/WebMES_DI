import { DataGrid, Column } from "devextreme-react/data-grid";
import "@/shared/assets/styles/table.scss";
import { Input, Select } from "@/shared";
import { Search } from "lucide-react";
import { useState } from "react";
import type { CatalogProduct } from "../../model/types";

type TargetProductTableProps = {
  onRowSelect: (product: CatalogProduct) => void;
};

export const TargetProductTable = ({ onRowSelect }: TargetProductTableProps) => {
  const [value, setValue] = useState("");
  return (
    <div className="order-registry-popup__table-wrapper">
      <div className="order-registry-table__header">
        <div className="order-registry-table__info">
          <h4 className="order-registry-table__heading">대상 제품 조회</h4>
          <p className="order-registry-table__text">전체 1 건</p>
        </div>
        <div className="order-registry-table__filter">
          <div className="order-registry-table__filter-field">
            <span className="order-registry-table__filter-label">구분</span>
            <Select
              className="order-registry-table__filter-select"
              data={[{ label: "전체", value: "entire" }]}
              value="entire"
            />
          </div>
          <div className="order-registry-table__filter-field">
            <span className="order-registry-table__filter-label">
              대상 제품 조회
            </span>
            <div className="order-registry-table__filter-input-wrapper">
              <Input
                className="order-registry-table__filter-input"
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
              <Search
                className="order-registry__filter-input-icon"
                color="#B4B5B9"
                size={20}
              />
            </div>
          </div>
        </div>
      </div>
      <div className="table-wrapper">
        <DataGrid
          className="custom-table"
          dataSource={[
            { id: 1, productNumber: "ACT-110", productName: "ACT-110", standard: "", majorCategory: "", productGroup: "", inventory: 0, signUp: 0, unit: "" },
          ]}
          showBorders
          keyExpr={"id"}
          showRowLines
          showColumnLines
          allowColumnResizing
          onRowClick={(e) => onRowSelect(e.data as CatalogProduct)}
        >
          <Column dataField="productNumber" caption="품번" alignment="center" />
          <Column
            dataField="productName"
            caption="품명"
            alignment="center"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="standard"
            caption="규격"
            alignment="center"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="majorCategory"
            caption="대분류"
            alignment="center"
          />
          <Column
            dataField="productGroup"
            caption="품목군"
            alignment="center"
          />
          <Column
            dataField="inventory"
            caption="재고"
            alignment="center"
            cellRender={({ value }) => (
              <div className="custom-table-cell right">{value}</div>
            )}
          />
          <Column dataField="signUp" caption="가입고" alignment="center" />
          <Column dataField="unit" caption="단위" alignment="center" />
        </DataGrid>
      </div>
    </div>
  );
};
