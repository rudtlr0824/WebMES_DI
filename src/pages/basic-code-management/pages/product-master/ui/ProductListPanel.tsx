import {
  Column,
  DataGrid,
  LoadPanel,
  type DataGridRef,
} from "devextreme-react/data-grid";
import { useMemo, useRef } from "react";
import { PanelHeader } from "@/shared";
import { useFilter } from "@/features/filter";
import { useItemsList } from "@/entities/item/api/queries";
import { useProductMasterStore } from "../model/store";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";

type ProductListPanelProps = {
  /** "" = 전체(제품+반제품), "G" = 제품, "W" = 반제품 */
  productType: string;
};

export const ProductListPanel = ({ productType }: ProductListPanelProps) => {
  /**
   * 예전엔 `useItemsList("G")` 로 제품만 불렀다 — 반제품은 볼 방법이 없었다
   * (2026-09-10 "조회조건에 구분(제품/반제품) 추가 필요").
   * 두 목록을 늘 받아 두고 구분에 따라 고른다 — 구분을 바꿀 때 다시 부르지 않는다.
   */
  const productQuery = useItemsList("G");
  const semiQuery = useItemsList("W");
  const isLoading = productQuery.isLoading || semiQuery.isLoading;
  const isError = productQuery.isError || semiQuery.isError;
  const { selectedProduct, setSelectedProduct } = useProductMasterStore();

  // 리본 `검색` 칸 — 품번/품명/규격. 비우면 전체 목록으로 돌아온다
  const searchTerm = useFilter((s) =>
    String(s.values.search ?? "")
      .trim()
      .toLowerCase(),
  );

  const data = useMemo(() => {
    const byType =
      productType === "G"
        ? (productQuery.data ?? [])
        : productType === "W"
          ? (semiQuery.data ?? [])
          : [...(productQuery.data ?? []), ...(semiQuery.data ?? [])];
    if (!searchTerm) return byType;
    return byType.filter((row) =>
      [row.itmCd, row.itmNm, row.itmSzNm].some((v) =>
        String(v ?? "")
          .toLowerCase()
          .includes(searchTerm),
      ),
    );
  }, [productType, productQuery.data, semiQuery.data, searchTerm]);

  // 들어오면 첫 제품을 골라 공정 · BOM 을 바로 보여 준다 (검수3 #69).
  // 제품 · 반제품 두 목록이 다 온 뒤에 고른다 — 먼저 온 쪽의 첫 행을 고르지 않게
  const gridRef = useRef<DataGridRef>(null);
  useAutoSelectFirstRow(
    isLoading ? undefined : data,
    Boolean(selectedProduct),
    setSelectedProduct,
    gridRef,
  );

  return (
    <div className="product-master__panel">
      {/* 리스트 헤더 — 제목 | 전체 N건 + 인쇄 (유진선 2026-08-07) */}
      <PanelHeader title="제품목록" count={isLoading ? "…" : data.length} />
      {isError && (
        <p className="product-master__panel-error" role="alert">
          목록을 불러오지 못했습니다.
        </p>
      )}
      <div className="product-master__panel-scroll">
        <DataGrid
          ref={gridRef}
          className="product-master__table product-master__table--product-list-cols"
          dataSource={data}
          keyExpr="itmCd"
          showColumnLines
          allowColumnResizing
          columnAutoWidth={false}
          height="100%"
          paging={{ enabled: false }}
          wordWrapEnabled={true}
          selectedRowKeys={[selectedProduct?.itmCd]}
          selection={{ mode: "single", showCheckBoxesMode: "none" }}
          onRowClick={(e) => setSelectedProduct(e.data)}
        >
          <LoadPanel
            enabled={isLoading}
            showIndicator={true}
            showPane={false}
          />
          {/* [1109] 왼쪽 20px 손잡이 열 — 이 목록은 순서를 옮기지 않아 비어 있다 */}
          <Column
            name="row-handle"
            caption=""
            width={20}
            fixed
            fixedPosition="left"
            cssClass="product-master__row-handle"
            allowResizing={false}
            allowSorting={false}
            allowReordering={false}
            cellRender={() => null}
          />

          {/* [1109]: 다섯 열 같은 폭, 모두 가운데 */}
          <Column
            dataField="itmCd"
            caption="품번"
            alignment="center"
            fixed
            fixedPosition="left"
          />
          <Column
            dataField="itmNm"
            caption="품명"
            alignment="center"
          />
          <Column
            dataField="itmSzNm"
            caption="규격"
            alignment="center"
          />
          <Column
            dataField="n1stItmGrpNm"
            caption="대분류"
            alignment="center"
          />
          <Column
            dataField="n2ndItmGrpNm"
            caption="중분류"
            alignment="center"
          />
        </DataGrid>
      </div>
    </div>
  );
};
