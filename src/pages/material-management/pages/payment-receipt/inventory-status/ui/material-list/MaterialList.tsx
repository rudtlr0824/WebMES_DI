import {
  DataGrid,
  Column,
  GroupPanel,
  Grouping,
} from "devextreme-react/data-grid";
import { useMemo } from "react";
import { materialListData } from "../../model/mock";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import "./styles.scss";

type MaterialListProps = {
  /** 조회단 `검색` — 화면에서 거른다. 비우면 원래 목록 */
  searchText?: string;
};

export const MaterialList = ({ searchText = "" }: MaterialListProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    if (!term) return materialListData;
    return materialListData.filter((row) =>
      [row.productNumber, row.productName, row.standard, row.correspondent]
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [searchText]);

  return (
    <div className="inventory-status__materials panel">
      {/* 리스트 헤더 — 마스터 리스트라 인쇄만 (유진선 2026-08-05 답변).
          제목은 옛 시안 `자재리스트` 를 목록 이름 규칙(`○○ 목록`)으로 */}
      <PanelHeader title="자재 목록" count={rows.length} />
      <DataGrid
        className="grid--grouping"
        height="100%"
        keyExpr={"turn"}
        ref={gridRef}
        dataSource={rows}
        showBorders
        showColumnHeaders
        showColumnLines
        showRowLines
        allowColumnResizing
        onContextMenuPreparing={handleContextMenuPreparing}
      >
        {/* 컬럼 그룹화 (2026-08-04 spec, [1002] 로그인현황과 동일) —
            [1608]은 마스터-디테일 화면이라 마스터(자재리스트)에만 적용 */}
        <GroupPanel visible />
        <Grouping contextMenuEnabled expandMode="rowClick" />
        <Column
          caption="순번"
          dataField="turn"
          alignment="center"
          width={80}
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
          caption="거래처"
          dataField="correspondent"
          alignment="center"
          cellRender={({ value }) => (
            <div className="custom-table-cell left">{value}</div>
          )}
        />
        <Column
          caption="현재고"
          dataField="currentStock"
          {...numberColumn("quantity")}
        />
      </DataGrid>
    </div>
  );
};
