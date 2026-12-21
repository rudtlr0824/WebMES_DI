import { useEffect, useMemo } from "react";
import {
  DataGrid,
  Column,
  Paging,
  Scrolling,
} from "devextreme-react/data-grid";
import { PanelHeader } from "@/shared";
import { useExportAsDocs } from "@/features/export-docs";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
// 위 목록은 금형코드관리와 같은 `GET /cd/mold` (경식님 2026-10-23 노션 답변)
import { useMoldListQuery } from "@/pages/basic-code-management/pages/mold-code-management/api";
import type { MoldCode } from "@/pages/basic-code-management/pages/mold-code-management/model/types";

type MoldListProps = {
  /** 리본 `검색` 칸 — 금형번호 · 금형명 · 규격 · 품번에 들어 있는 글자로 거른다. 비우면 전체 */
  searchText?: string;
  selectedKey?: string | null;
  onSelect?: (row: MoldCode) => void;
};

const renderLeftCell = ({ value }: { value?: string }) => (
  <div className="custom-table-cell left">{value}</div>
);
const SINGLE_SELECTION = { mode: "single" } as const;

/**
 * 금형도면관리 위 목록 — 금형을 고르면 아래에 그 금형의 도면 이력이 나온다.
 * 금형 화면 시안은 없다 — [1801] 문서관리 모양에 금형코드관리의 칸(금형번호 · 차수 · 금형명)을 쓴다
 */
export const MoldList = ({
  searchText = "",
  selectedKey = null,
  onSelect,
}: MoldListProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const listQuery = useMoldListQuery();

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (listQuery.isFetching) grid.beginCustomLoading("로딩 중...");
    else grid.endCustomLoading();
    return () => grid.endCustomLoading();
  }, [gridRef, listQuery.isFetching]);

  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    return (listQuery.data ?? []).filter(
      (row) =>
        !term ||
        [row.moldNo, row.moldNm, row.moldSz, row.itmCd]
          .join(" ")
          .toLowerCase()
          .includes(term),
    );
  }, [listQuery.data, searchText]);
  const selectedRowKeys = useMemo(
    () => (selectedKey ? [selectedKey] : []),
    [selectedKey],
  );
  // 들어오면 첫 금형을 골라 금형도면 이력을 바로 보여 준다 (검수3 #69)
  useAutoSelectFirstRow(rows, Boolean(selectedKey), onSelect, gridRef);

  return (
    <div className="mold-list panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄 */}
      <PanelHeader title="금형목록" count={rows.length} />
      <div className="mold-list__scroll">
        <DataGrid
          className="mold-list__grid"
          height="100%"
          ref={gridRef}
          dataSource={rows}
          keyExpr="id"
          showBorders
          showColumnHeaders
          showColumnLines
          showRowLines
          allowColumnResizing
          selection={SINGLE_SELECTION}
          selectedRowKeys={selectedRowKeys}
          onRowClick={(e) => {
            const row = e.data as MoldCode | undefined;
            if (e.rowType === "data" && row) onSelect?.(row);
          }}
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <Scrolling
            mode="standard"
            showScrollbar="always"
            useNative={true}
            preloadEnabled
          />
          <Paging enabled={false} />
          {/* 순번 80 — [1801] 문서목록과 같은 폭, 나머지는 나눠 쓴다 */}
          <Column
            caption="순번"
            alignment="center"
            width={80}
            cellRender={renderTurnCell}
          />
          <Column caption="금형번호" dataField="moldNo" alignment="center" />
          <Column caption="차수" dataField="moldSeq" alignment="center" width={80} />
          <Column
            caption="금형명"
            dataField="moldNm"
            alignment="center"
            cellRender={renderLeftCell}
          />
          <Column
            caption="규격"
            dataField="moldSz"
            alignment="center"
            cellRender={renderLeftCell}
          />
          <Column caption="품번" dataField="itmCd" alignment="center" />
        </DataGrid>
      </div>
    </div>
  );
};

/** 순번은 거른 뒤 화면 순서 */
const renderTurnCell = ({ rowIndex }: { rowIndex: number }) => <span>{rowIndex + 1}</span>;
