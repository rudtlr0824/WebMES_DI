import { useEffect, useMemo } from "react";
import {
  DataGrid,
  Column,
  Paging,
  Scrolling,
} from "devextreme-react/data-grid";
import { useExportAsDocs } from "@/features/export-docs";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import { PanelHeader } from "@/shared";
// 매입단가관리와 같은 API (검수3 #119 — "api는 매입단가관리 화면과 동일")
import { usePurPrcMtrlMstListQuery } from "@/pages/purchase-management/pages/purchase-unit-price-management/api";
import { mapMstItemToRow } from "@/pages/purchase-management/pages/purchase-unit-price-management/model/map";
import type { UnitPriceMasterRow } from "@/pages/purchase-management/pages/purchase-unit-price-management/model/types";
import "./styles.scss";

/** 검색어는 화면에서 거른다 — 목록 API 에 검색 파라미터가 없다 */
function rowMatchesSearch(row: UnitPriceMasterRow, term: string): boolean {
  if (!term) return true;
  return [
    row.purchaser,
    row.category,
    row.productNumber,
    row.productName,
    row.standard,
  ]
    .join(" ")
    .toLowerCase()
    .includes(term);
}

const renderLeftCell = ({ value }: { value?: string }) => (
  <div className="custom-table-cell left">{value}</div>
);

type MaterialListTableProps = {
  /** 조회단 `구분` — 조회 파라미터 itm_grp_clss_cd (비우면 전체) */
  itmGrpClssCd: string;
  /**
   * `전체` 일 때 보일 품목그룹분류 코드 — API 는 비우면 원자재까지 모두 주므로 화면에서
   * 구분 목록(제품 · 반제품 · 상품)에 있는 것만 남긴다
   */
  categoryCodes: string[];
  searchText?: string;
  selectedRowKey?: string | null;
  onRowSelect?: (row: UnitPriceMasterRow) => void;
};

/**
 * [1200] 자재 목록 — `GET /pur/prc/mtrl/mst/list`. 업체명은 품목의 주거래처(co_nm),
 * 적용일자는 그 단가의 적용일자다
 */
export const MaterialListTable = ({
  itmGrpClssCd,
  categoryCodes,
  searchText = "",
  selectedRowKey,
  onRowSelect,
}: MaterialListTableProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const listQuery = usePurPrcMtrlMstListQuery({
    itm_grp_clss_cd: itmGrpClssCd || undefined,
  });

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (listQuery.isFetching) grid.beginCustomLoading("로딩 중...");
    else grid.endCustomLoading();
    return () => grid.endCustomLoading();
  }, [gridRef, listQuery.isFetching]);

  const searchTerm = useMemo(() => searchText.trim().toLowerCase(), [searchText]);
  const rows = useMemo(
    () =>
      (listQuery.data ?? [])
        .filter(
          (item) =>
            itmGrpClssCd !== "" ||
            categoryCodes.includes(item.itm_grp_clss_cd ?? ""),
        )
        .map(mapMstItemToRow)
        .filter((row) => rowMatchesSearch(row, searchTerm)),
    [listQuery.data, searchTerm, itmGrpClssCd, categoryCodes],
  );
  // 들어오면 첫 품목을 골라 단가 이력을 바로 보여 준다 (검수3 #69)
  useAutoSelectFirstRow(rows, Boolean(selectedRowKey), onRowSelect, gridRef);
  const selectedRowKeys = useMemo(
    () => (selectedRowKey ? [selectedRowKey] : []),
    [selectedRowKey],
  );

  return (
    <div className="product-price-material-list">
      {/* 리스트 헤더 — 마스터 리스트라 인쇄만
          (유진선 2026-08-05: 마스터 = 제목 | 전체 N건 + 인쇄) */}
      {/* 구버전 시안 `자재리스트` → VER.3 목록 이름 `○○ 목록` */}
      <PanelHeader title="자재 목록" count={rows.length} />
      <DataGrid
        className="product-price-material-list__grid"
        ref={gridRef}
        height="100%"
        dataSource={rows}
        keyExpr="id"
        showBorders
        showColumnHeaders
        showColumnLines
        showRowLines
        allowColumnResizing
        selectedRowKeys={selectedRowKeys}
        selection={SINGLE_SELECTION}
        onRowClick={(e) => {
          const row = e.data as UnitPriceMasterRow | undefined;
          if (row?.id) onRowSelect?.(row);
        }}
        onContextMenuPreparing={handleContextMenuPreparing}
      >
        {/* 페이지네이션 없이 목록 안에서 스크롤 ([1002] 로그인현황과 동일) */}
        <Scrolling
          mode="standard"
          showScrollbar="always"
          useNative={true}
          preloadEnabled
        />
        <Paging enabled={false} />
        <Column
          caption="순번"
          dataField="turn"
          alignment="center"
          // 구버전 시안: 순번 50, 나머지 여섯 칸은 같은 폭
          width={50}
        />
        <Column
          caption="업체명"
          dataField="purchaser"
          alignment="center"
          cellRender={renderLeftCell}
        />
        <Column caption="구분" dataField="category" alignment="center" />
        <Column caption="품번" dataField="productNumber" alignment="center" />
        <Column
          caption="품명"
          dataField="productName"
          alignment="center"
          cellRender={renderLeftCell}
        />
        <Column
          caption="규격"
          dataField="standard"
          alignment="center"
          cellRender={renderLeftCell}
        />
        <Column caption="적용일자" dataField="applyDate" alignment="center" />
      </DataGrid>
    </div>
  );
};

/** 렌더마다 새 객체를 넘기지 않는다 — DevExtreme 가 선택을 다시 그린다 */
const SINGLE_SELECTION = { mode: "single" } as const;
