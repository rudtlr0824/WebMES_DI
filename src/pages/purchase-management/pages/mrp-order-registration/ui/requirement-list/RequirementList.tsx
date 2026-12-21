import {
  Column,
  DataGrid,
  Paging,
  Scrolling,
  Selection,
} from "devextreme-react/data-grid";
import { useEffect } from "react";
import { useExportAsDocs } from "@/features/export-docs";
import { Button, PanelHeader, numberColumn } from "@/shared";
import type { RequirementRow } from "../../model/types";

type RequirementListProps = {
  rows: RequirementRow[];
  loading?: boolean;
  /** 비었을 때 문구 — 매입처를 고르지 않았으면 그 안내 */
  emptyText?: string;
  checkedKeys: string[];
  onCheckedChange: (keys: string[]) => void;
  /** 머리글 `추가` — 체크한 행을 발주 목록에 붙인다 */
  onAdd: () => void;
};

const leftCell = ({ value }: { value?: unknown }) => (
  <div className="custom-table-cell left">{String(value ?? "")}</div>
);

/**
 * 소요량 목록 — 시안 6507:67096 (체크 60, 나머지 여덟 칸 107.5).
 * 노션 [1506]: 행을 체크하고 머리글 `추가` 를 누르면 발주 목록에 행으로 붙는다
 */
export const RequirementList = ({
  rows,
  loading = false,
  emptyText,
  checkedKeys,
  onCheckedChange,
  onAdd,
}: RequirementListProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (loading) grid.beginCustomLoading("로딩 중...");
    else grid.endCustomLoading();
    return () => grid.endCustomLoading();
  }, [gridRef, loading]);

  return (
    <div className="mrp-list panel">
      <PanelHeader title="소요량 목록" count={rows.length} onSearch={() => {}}>
        <Button
          className="mrp-list__header-btn"
          onClick={onAdd}
          disabled={checkedKeys.length === 0}
        >
          추가
        </Button>
      </PanelHeader>
      {/* 안내 문구(emptyText)가 뜨는 동안 빈 목록 아이콘을 ＋ 로 (overrides.scss) */}
      <div
        className={`mrp-list__scroll${emptyText ? " grid-awaiting-select" : ""}`}
      >
        <DataGrid
          ref={gridRef}
          className="mrp-list__grid"
          height="100%"
          dataSource={rows}
          keyExpr="id"
          showBorders
          showRowLines
          showColumnLines
          allowColumnResizing
          noDataText={emptyText}
          selectedRowKeys={checkedKeys}
          onSelectionChanged={(e) =>
            onCheckedChange((e.selectedRowKeys ?? []) as string[])
          }
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <Selection mode="multiple" showCheckBoxesMode="always" />
          <Scrolling mode="standard" showScrollbar="always" useNative />
          <Paging enabled={false} />
          <Column type="selection" width={60} />
          {/* 품번은 140 — 시안 107.5 로는 `650-PRD-PRS-013`(119 + 여백 16)이 잘렸다 */}
          <Column
            dataField="productNumber"
            caption="품번"
            alignment="center"
            width={140}
          />
          {/* 품명은 남은 폭 — 모든 칸에 폭을 주면 표가 패널 중간에서 끊긴다 */}
          <Column
            dataField="productName"
            caption="품명"
            alignment="center"
            minWidth={108}
            cellRender={leftCell}
          />
          <Column
            dataField="standard"
            caption="규격"
            alignment="center"
            width={108}
            cellRender={leftCell}
          />
          <Column
            dataField="unitPrice"
            caption="단가"
            width={108}
            {...numberColumn("price")}
          />
          <Column
            dataField="totalQty"
            caption="총소요량"
            width={108}
            {...numberColumn("quantity")}
          />
          <Column
            dataField="orderedQty"
            caption="구매발주량"
            width={108}
            {...numberColumn("quantity")}
          />
          {/* 재고 — 소요량 응답(`/pur/ord/mtrl`)에 재고 값이 없다. 소요량 전개와 같이
              칸만 두고 비운다 */}
          <Column name="stock" caption="재고" width={108} alignment="right" />
          <Column
            dataField="netQty"
            caption="순소요량"
            width={108}
            {...numberColumn("quantity")}
          />
        </DataGrid>
      </div>
    </div>
  );
};
