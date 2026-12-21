import { useEffect, useMemo, useState } from "react";
import {
  DataGrid,
  Column,
  SearchPanel,
} from "devextreme-react/data-grid";
import { PanelHeader, numberColumn } from "@/shared";
import { useExportAsDocs } from "@/features/export-docs";
import type { MtrlCalcDtlListItem } from "../../api";
import { mapDtlItemToRow } from "../../model/map";
import "./styles.scss";

export type MaterialRequirementProps = {
  items?: MtrlCalcDtlListItem[];
  loading?: boolean;
  /** 수주 행을 골랐는지 — 고르기 전에는 목록 대신 안내를 띄운다 */
  selected?: boolean;
};

export const MaterialRequirement = ({
  items,
  loading,
  selected = false,
}: MaterialRequirementProps) => {
  const [searchVisible, setSearchVisible] = useState(false);
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  const rows = useMemo(
    () => (selected ? (items ?? []).map(mapDtlItemToRow) : []),
    [items, selected],
  );

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (loading) {
      grid.beginCustomLoading("계산 중...");
    } else {
      grid.endCustomLoading();
    }
    return () => grid.endCustomLoading();
  }, [gridRef, loading]);

  return (
    <div className="material-requirement panel panel--list">
      {/* 디테일 리스트라 헤더에 검색과 인쇄를 둔다
          (UI GUIDE 04. List, 시안 6207:63051) */}
      <PanelHeader
        title="자재 소요량 현황"
        count={rows.length}
        onSearch={() => setSearchVisible((prev) => !prev)}
        searchActive={searchVisible}
      />

      {/* 첫 진입에도 머리글(컬럼)은 보인다 — 고르기 전에는 ＋ 안내만 (하산 2026-11-09).
          수주 행을 고르면 저장된 계산 결과가 채워진다 (백엔드 C1, 2026-10-09) */}
      <div
        className={`material-requirement__table-wrapper${selected ? "" : " grid-awaiting-select"}`}
      >
        <DataGrid
          className={`material-requirement__table ${searchVisible ? "grid--search-visible" : ""}`}
          ref={gridRef}
          // 행이 많아도 패널 밖으로 넘치지 않고 그리드 안에서 스크롤한다
          height="100%"
          dataSource={rows}
          keyExpr="id"
          showBorders
          showRowLines
          showColumnLines
          allowColumnResizing
          // 고른 순번에 저장된 결과가 없을 때 — 계산을 돌리라고 알려 준다
          noDataText={
            selected
              ? "계산 내역이 없습니다. [소요량 계산] 을 눌러 주세요."
              : "수주 목록에서 항목을 선택해 주세요."
          }
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <SearchPanel visible={searchVisible} width={220} placeholder="검색" />
          <Column
            dataField="purchaserName"
            caption="매입처명"
            alignment="left"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column dataField="productNumber" caption="품번" alignment="center" />
          <Column
            dataField="productName"
            caption="품명"
            alignment="left"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="standard"
            caption="규격"
            alignment="left"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="unitPrice"
            caption="단가"
            {...numberColumn("price")}
          />
          <Column
            dataField="totalAmount"
            caption="총소요량"
            {...numberColumn("quantity")}
          />
          <Column
            dataField="purchaseOrderQuantity"
            caption="구매발주량"
            {...numberColumn("quantity")}
          />
          <Column
            dataField="inventory"
            caption="재고"
            {...numberColumn("quantity")}
          />
          <Column
            dataField="netRequirement"
            caption="순소요량"
            {...numberColumn("quantity")}
          />
        </DataGrid>
      </div>
    </div>
  );
};
