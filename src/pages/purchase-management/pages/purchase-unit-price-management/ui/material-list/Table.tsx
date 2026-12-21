import { useEffect, useMemo, useState } from "react";
import {
  DataGrid,
  Column,
  Paging,
  Scrolling,
} from "devextreme-react/data-grid";
import { PanelHeader, numberColumn } from "@/shared";
import { useExportAsDocs } from "@/features/export-docs";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import { useReselectOnConditionChange } from "@/shared/hooks/useReselectOnConditionChange";
import { usePurPrcMtrlMstListQuery } from "../../api";
import { mapMstItemToRow } from "../../model/map";
import type { UnitPriceMasterRow } from "../../model/types";
import "./styles.scss";

/** 검색어는 화면에서 거른다 — 목록 API 에 검색 파라미터가 없다 */
function rowMatchesSearch(row: UnitPriceMasterRow, term: string): boolean {
  if (!term) return true;
  return [
    row.firstGroup,
    row.secondGroup,
    row.productNumber,
    row.productName,
    row.standard,
    row.purchaser,
  ]
    .join(" ")
    .toLowerCase()
    .includes(term);
}

type MaterialListProps = {
  /** 필터의 `품목구분` — 조회 파라미터 itm_grp_clss_cd */
  itmGrpClssCd: string;
  searchText?: string;
  selectedRowKey?: string | null;
  /** 단가 이력에 저장하지 않은 변경이 있다 — 조건을 바꿔도 고른 자재를 바꾸지 않는다 */
  isEditing?: boolean;
  onRowSelect?: (row: UnitPriceMasterRow) => void;
  /** 조회 조건을 바꿨더니 목록이 비었다 — 단가 이력을 비운다 */
  onSelectionLost?: () => void;
};

export const MaterialList = ({
  itmGrpClssCd,
  searchText = "",
  selectedRowKey,
  isEditing = false,
  onRowSelect,
  onSelectionLost,
}: MaterialListProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const [searchVisible, setSearchVisible] = useState(false);

  const listQuery = usePurPrcMtrlMstListQuery({
    itm_grp_clss_cd: itmGrpClssCd || undefined,
  });

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (listQuery.isFetching) {
      grid.beginCustomLoading("로딩 중...");
    } else {
      grid.endCustomLoading();
    }
    return () => grid.endCustomLoading();
  }, [gridRef, listQuery.isFetching]);

  const searchTerm = useMemo(
    () => searchText.trim().toLowerCase(),
    [searchText],
  );
  const rows = useMemo(
    () =>
      (listQuery.data ?? [])
        .map(mapMstItemToRow)
        .filter((r) => rowMatchesSearch(r, searchTerm)),
    [listQuery.data, searchTerm],
  );
  // 들어오면 첫 자재를 골라 단가 이력을 바로 보여 준다 (검수3 #69)
  useAutoSelectFirstRow(rows, Boolean(selectedRowKey), onRowSelect, gridRef);
  // 품목구분 · 검색어를 바꿨는데 고른 자재가 목록에 없으면 첫 자재를 고른다 (비면 단가 이력을
  // 비운다). 예전에는 목록에서 빠진 자재의 단가 이력이 그대로 남고 `행추가` 도 켜져 있었다
  useReselectOnConditionChange({
    conditionKey: `${itmGrpClssCd}|${searchTerm}`,
    isFetching: listQuery.isFetching,
    rows,
    hasSelection: Boolean(selectedRowKey),
    isSelected: (row) => row.id === selectedRowKey,
    isBlocked: () => isEditing,
    onSelect: (row) => onRowSelect?.(row),
    onClear: () => onSelectionLost?.(),
  });

  return (
    <div className="unit-price-material-list panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄 */}
      <PanelHeader
        title="자재 리스트"
        count={rows.length}
        onSearch={() => setSearchVisible((prev) => !prev)}
        searchActive={searchVisible}
      />
      <div className="unit-price-material-list__table-wrapper">
        <DataGrid
          className="unit-price-material-list__table"
          ref={gridRef}
          dataSource={rows}
          keyExpr="id"
          showBorders
          showRowLines
          showColumnLines
          allowColumnResizing
          selectedRowKeys={selectedRowKey ? [selectedRowKey] : []}
          selection={{ mode: "single" }}
          onRowClick={(e) => {
            const row = e.data as UnitPriceMasterRow;
            if (row?.id) onRowSelect?.(row);
          }}
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          {/* 페이저 없이 스크롤 — 유진선 2026-08-07 "전부 스크롤 방식으로 통일".
              선언이 없으면 DevExtreme 기본값이 20행 페이징이라, 48건이 와도
              20건만 그려지고 아래에 페이저가 붙는다 */}
          <Scrolling
            mode="standard"
            showScrollbar="always"
            useNative={true}
            preloadEnabled
          />
          <Paging enabled={false} />
          {/* 대그룹 / 중그룹 / 자재코드 / 자재명 / 규격 / 적용일자 / 단가 / 통화
              — `자재코드` 는 2026-08-27 구매관리 PPT 4쪽 요청으로 추가했다
              (응답의 itm_cd, 디테일 조회에 쓰던 값이라 새 API 는 필요 없다) */}
          {/* 시안 6425:90962 — 8 칸 모두 같은 폭 */}
          <Column
            dataField="firstGroup"
            caption="대그룹"
            alignment="center"
          />
          <Column
            dataField="secondGroup"
            caption="중그룹"
            alignment="center"
          />
          <Column
            dataField="productNumber"
            caption="자재코드"
            alignment="center"
          />
          <Column
            dataField="productName"
            caption="자재명"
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
            dataField="applyDate"
            caption="적용일자"
            alignment="center"
          />
          <Column
            dataField="unitPrice"
            caption="단가"
            {...numberColumn("price")}
          />
          <Column
            dataField="currency"
            caption="통화"
            alignment="center"
          />
        </DataGrid>
      </div>
    </div>
  );
};
