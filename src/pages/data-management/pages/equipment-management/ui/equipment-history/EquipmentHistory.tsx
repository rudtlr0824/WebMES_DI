import { useEffect, useMemo } from "react";
import {
  DataGrid,
  Column,
  Paging,
  Scrolling,
} from "devextreme-react/data-grid";
import { PanelHeader, numberColumn } from "@/shared";
import { useExportAsDocs } from "@/features/export-docs";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
// 위 목록은 설비코드관리와 같은 `GET /cd/eq` (경식님 2026-10-23 노션 답변 — 전용 목록 API 없음)
import { useEqListQuery } from "@/pages/basic-code-management/pages/equipment-code/api";
import type { EquipmentCode } from "@/pages/basic-code-management/pages/equipment-code/model/types";

type EquipmentHistoryProps = {
  /** 리본 `검색` 칸 — 글자 칸들에 들어 있는 글자로 거른다. 비우면 전체 */
  searchText?: string;
  /** 조회단 `구분` — 설비유형 코드(L-700). 비우면 전체 */
  eqTpCd?: string;
  selectedKey?: string | null;
  onSelect?: (row: EquipmentCode) => void;
};

const renderLeftCell = ({ value }: { value?: string }) => (
  <div className="custom-table-cell left">{value}</div>
);
const SINGLE_SELECTION = { mode: "single" } as const;

/** [1803] 설비도면 이력관리 위 목록 — 설비를 고르면 아래에 그 설비의 도면 이력이 나온다 */
export const EquipmentHistory = ({
  searchText = "",
  eqTpCd = "",
  selectedKey = null,
  onSelect,
}: EquipmentHistoryProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const listQuery = useEqListQuery();

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (listQuery.isFetching) grid.beginCustomLoading("로딩 중...");
    else grid.endCustomLoading();
    return () => grid.endCustomLoading();
  }, [gridRef, listQuery.isFetching]);

  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    return (listQuery.data ?? [])
      .filter((row) => !eqTpCd || row.eqTpCd === eqTpCd)
      .filter(
        (row) =>
          !term ||
          [row.eqTpNm, row.prodEqNo, row.eqNm, row.eqMdlNm, row.eqMkrNm, row.eqDesc]
            .join(" ")
            .toLowerCase()
            .includes(term),
      );
  }, [listQuery.data, searchText, eqTpCd]);
  const selectedRowKeys = useMemo(
    () => (selectedKey ? [selectedKey] : []),
    [selectedKey],
  );
  // 들어오면 첫 설비를 골라 설비도면 이력을 바로 보여 준다 (검수3 #69)
  useAutoSelectFirstRow(rows, Boolean(selectedKey), onSelect, gridRef);

  return (
    <div className="equipment-list panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄.
          제목은 옛 시안 [1803] 3993:36822 `설비도면 이력 관리` (전에는 다른 화면의 `수주 물품 목록`) */}
      <PanelHeader title="설비도면이력관리" count={rows.length} />
      <div className="equipment-list__scroll">
        <DataGrid
          className="equipment-list__grid"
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
            const row = e.data as EquipmentCode | undefined;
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
          {/* 칸 폭 — 옛 시안 3993:36831: 수량 100 · 구입일자 150 · 비고 300,
              나머지(구분 · 코드 · 설비명 · 모델 · 제작사)는 나눠 쓴다. 순번 80.
              설비코드관리 칸으로: 구분 = 설비유형, 구입일자 = 구입년월 */}
          <Column caption="순번" dataField="rn" alignment="center" width={80} />
          <Column caption="구분" dataField="eqTpNm" alignment="center" />
          <Column caption="코드" dataField="prodEqNo" alignment="center" />
          <Column
            caption="설비명"
            dataField="eqNm"
            alignment="center"
            cellRender={renderLeftCell}
          />
          <Column caption="모델" dataField="eqMdlNm" alignment="center" />
          <Column
            caption="수량"
            dataField="eqQty"
            width={100}
            {...numberColumn("quantity")}
          />
          <Column
            caption="구입일자"
            dataField="eqPurYrmon"
            alignment="center"
            width={150}
          />
          <Column
            caption="제작사"
            dataField="eqMkrNm"
            alignment="center"
            cellRender={renderLeftCell}
          />
          <Column
            caption="비고"
            dataField="eqDesc"
            alignment="center"
            width={300}
            cellRender={renderLeftCell}
          />
        </DataGrid>
      </div>
    </div>
  );
};
