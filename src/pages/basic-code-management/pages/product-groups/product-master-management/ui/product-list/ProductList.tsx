import "./styles.scss";
import type { ProductListProps } from "./types";
import {
  DataGrid,
  Column,
  LoadPanel,
  Paging,
  Selection,
} from "devextreme-react/data-grid";
import type { DataGridRef } from "devextreme-react/cjs/data-grid";
import { ConfirmPopup, isRowInUse, PanelHeader } from "@/shared";
import { getUnsavedChangesSnapshot } from "@/shared/hooks/useUnsavedChangesRegistration";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCreateProductStore } from "@/features/product-master/create/model/store";
import {
  useUpdateProductStore,
  type Product,
} from "@/features/product-master/update/model";
import { useFilter } from "@/features/filter";
import { useProductMasterItemListQuery } from "../../api/queries";
import type { ProductListRow } from "../../api/map";

function rowMatchesSearch(row: Product, term: string): boolean {
  if (!term) return true;
  const hay = [
    row.itemNumber,
    row.itemName,
    row.specification,
    row.majorClassification,
  ]
    .join(" ")
    .toLowerCase();
  return hay.includes(term);
}

export const ProductList: React.FC<ProductListProps> = ({
  itmGrpClssCdApplied,
}) => {
  const { isCreateProductOpen, setIsCreateProductOpen } =
    useCreateProductStore();
  const { setSelectedProduct, selectedProduct } = useUpdateProductStore();
  const filterValues = useFilter((s) => s.values);
  const searchTerm = useMemo(
    () => String(filterValues.search ?? "").trim().toLowerCase(),
    [filterValues.search],
  );

  const gridRef = useRef<DataGridRef>(null);

  /**
   * 상세에서 고치던 값을 저장하지 않은 채 다른 품목을 누르면 먼저 묻는다.
   * 예전에는 묻지 않고 바로 바꿔서 고친 내용이 조용히 사라졌다 (2026-09-29).
   */
  const [pendingRow, setPendingRow] = useState<Product | null>(null);

  const openRow = (row: Product) => {
    setIsCreateProductOpen(false);
    setSelectedProduct(row);
  };

  /** `취소` — 그리드는 누른 행을 이미 선택해 두었으므로 원래 행으로 되돌린다 */
  const restoreSelection = () => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    const key = selectedProduct?.itemNumber;
    if (key) void grid.selectRows([key], false);
    else grid.clearSelection();
  };
  const listQuery = useProductMasterItemListQuery(itmGrpClssCdApplied);
  const rows = useMemo(() => {
    const data = listQuery.data ?? [];
    return data.filter((r) => rowMatchesSearch(r, searchTerm));
  }, [listQuery.data, searchTerm]);

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (listQuery.isFetching) {
      grid.beginCustomLoading("로딩 중...");
    } else {
      grid.endCustomLoading();
    }
    return () => grid.endCustomLoading();
  }, [listQuery.isFetching]);

  /**
   * 추가/저장 직후 해당 행에 포커스가 잡혀야 한다.
   * `selectedRowKeys` prop 은 그 순간 그리드 내부 데이터에 아직 행이 없어서
   * 키가 버려진다 — 훅이 행이 실제로 그려진 뒤(onContentReady) 선택하고,
   * 행이 많을 때도 보이도록 그 행까지 스크롤한다 (2026-10-02 회의).
   */
  const { focusRow, onContentReady: handleFocusContentReady } =
    useGridRowFocus(gridRef);
  // 수정 저장은 선택을 바꾸지 않고 목록만 다시 불러온다 — 재조회 때도 다시 보여 준다
  useEffect(() => {
    if (selectedProduct?.itemNumber) focusRow(selectedProduct.itemNumber);
  }, [selectedProduct, listQuery.data, focusRow]);
  // 들어오면 첫 품목을 골라 상세를 바로 보여 준다 (검수3 #69)
  useAutoSelectFirstRow(
    rows,
    Boolean(selectedProduct) || isCreateProductOpen,
    openRow,
  );

  const handleContentReady = () => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (!selectedProduct?.itemNumber) {
      if (grid.getSelectedRowKeys().length) grid.clearSelection();
      return;
    }
    handleFocusContentReady();
  };

  return (
    <div className="product__table-wrapper panel">
      <PanelHeader
        title="품목 목록"
        count={listQuery.isLoading && rows.length === 0 ? "…" : rows.length}
      />
      {listQuery.isError && (
        <p className="product__table-error" role="alert">
          목록을 불러오지 못했습니다.
        </p>
      )}
      <div className="product__table-scroll">
        <DataGrid
          className="product__table"
          height="100%"
          ref={gridRef}
          dataSource={rows}
          showBorders
          keyExpr={"itemNumber"}
          showRowLines
          allowColumnResizing
          showColumnLines
          onContentReady={handleContentReady}
          onRowClick={(e) => {
            const row = e.data as Product;
            const isOther = row.itemNumber !== selectedProduct?.itemNumber;
            if (isOther && getUnsavedChangesSnapshot().hasDirty) {
              setPendingRow(row);
              return;
            }
            openRow(row);
          }}
          onRowPrepared={(e) => {
            if (e.rowType !== "data") return;
            const row = e.data as ProductListRow | undefined;
            e.rowElement.classList.toggle(
              "row-disabled",
              !isRowInUse(row?.deltFlg),
            );
          }}
        >
          {/* 페이저 없이 스크롤 — 유진선 2026-08-07 "전부 스크롤 방식으로 통일".
              선언이 없으면 DevExtreme 기본값이 20행 페이징이라, 48건이 와도
              20건만 그려지고 아래에 1·2·3 페이저가 붙었다 (2026-08-28 지적).
              높이는 `height="auto"` 라 그리드가 행 수만큼 자라고, 스크롤은
              감싸고 있는 `.product__table-scroll` 이 맡는다. */}
          <Paging enabled={false} />
          <Selection mode="single" />
          <LoadPanel enabled showIndicator showPane />
          {/* 틀고정 — 가로 스크롤에도 품번은 왼쪽에 남는다. */}
          <Column
            dataField="itemNumber"
            caption="품번"
            alignment="center"
            fixed
            fixedPosition="left"
          />
          <Column
            dataField="itemName"
            caption="품명"
            // 시안(4867:41714): 품명도 가운데 정렬
            alignment="center"
          />
          <Column
            dataField="specification"
            caption="대분류"
            alignment="center"
          />
          <Column
            dataField="majorClassification"
            caption="중분류"
            alignment="center"
          />
        </DataGrid>
      </div>
      <ConfirmPopup
        isOpen={pendingRow !== null}
        text="저장되지 않은 변경사항이 있습니다. 페이지를 이동하시겠습니까?"
        btnCount="double"
        cancelText="취소"
        okText="이동"
        onCancel={() => {
          setPendingRow(null);
          restoreSelection();
        }}
        onConfirm={() => {
          if (pendingRow) openRow(pendingRow);
          setPendingRow(null);
        }}
      />
    </div>
  );
};
