import {
  DataGrid,
  Column,
  Paging,
  Scrolling,
  Selection,
} from "devextreme-react/data-grid";
import { useEffect, useMemo, useRef } from "react";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader } from "@/shared";
import { filterRowsBySearch } from "@/shared/utils";
import { useFilter } from "@/features/filter";
import { usePurOrdMstListQuery } from "../../api";
import { mapMstItemToRow } from "../../model/map";
import type { MasterListItem } from "../../model/types";
import "./styles.scss";

type OrderingMasterListProps = {
  /** 조회단 `검색` — 매입처 · 발주번호로 거른다 */
  searchText?: string;
  /** 조회단 `매입처` — 비면 전체 (`co_cd`) */
  purCoCd?: string;
  /** 새 발주를 쓰는 중 — 첫 행을 저절로 고르지 않는다 (작성 중인 폼이 사라진다) */
  isAdding?: boolean;
  onRowSelect?: (row: MasterListItem) => void;
  /** 조회 조건을 바꿨더니 고른 발주가 없고 목록도 비었다 — 상세를 비운다 */
  onSelectionLost?: () => void;
  selectedRowKey?: string | null;
};

export const OrderingMasterList = ({
  searchText = "",
  purCoCd = "",
  isAdding = false,
  onRowSelect,
  onSelectionLost,
  selectedRowKey,
}: OrderingMasterListProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  const filterValues = useFilter((s) => s.values);
  const params = useMemo(
    () => ({
      fm_dt: String(filterValues.start ?? ""),
      to_dt: String(filterValues.end ?? ""),
      area_cd: "001",
      ...(purCoCd ? { co_cd: purCoCd } : {}),
    }),
    [filterValues.start, filterValues.end, purCoCd],
  );
  const listQuery = usePurOrdMstListQuery(params);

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

  const rows = useMemo(
    () =>
      filterRowsBySearch((listQuery.data ?? []).map(mapMstItemToRow), searchText, [
        "purchaser",
        "orderNumber",
      ]),
    [listQuery.data, searchText],
  );
  // 들어오면 첫 발주를 골라 상세 정보 · 물품 내역을 바로 보여 준다 (검수3 #69)
  useAutoSelectFirstRow(
    rows,
    Boolean(selectedRowKey) || isAdding,
    onRowSelect,
    gridRef,
  );

  /*
   * 조회 조건(기간 · 매입처 · 검색어)을 바꿨는데 고른 발주가 새 목록에 없으면 첫 발주를
   * 고른다 (목록이 비면 상세를 비운다). 예전에는 목록에서 빠진 발주가 오른쪽 상세에 그대로
   * 남아, 매입처 `한빛프레스테크` 로 거른 목록 옆에 `유진정공` 발주가 보였다 (2026-11-09).
   * 고른 발주가 없을 때(빈 목록에서 다시 조회 등)도 첫 발주를 고른다 — 검수3 #69.
   * 조건을 바꿀 때만 본다 — 저장한 발주가 지금 조건 밖이어도 저장 직후에는 그대로 둔다
   */
  const conditionKey = `${params.fm_dt}|${params.to_dt}|${purCoCd}|${searchText}`;
  const checkedConditionKey = useRef(conditionKey);
  useEffect(() => {
    if (checkedConditionKey.current === conditionKey || listQuery.isFetching) return;
    checkedConditionKey.current = conditionKey;
    // 새 발주를 쓰는 중이면 폼을 건드리지 않는다
    if (isAdding) return;
    if (selectedRowKey && rows.some((row) => row.id === selectedRowKey)) return;
    if (rows[0]) onRowSelect?.(rows[0]);
    else if (selectedRowKey) onSelectionLost?.();
  }, [
    conditionKey,
    listQuery.isFetching,
    isAdding,
    selectedRowKey,
    rows,
    onRowSelect,
    onSelectionLost,
  ]);

  // 등록·수정한 발주를 선택하고 그 행까지 스크롤한다 (2026-10-02 회의:
  // 행이 많으면 저장한 행을 찾을 수 없었다). 재조회 때도 다시 보여 준다.
  const { focusRow, onContentReady } = useGridRowFocus(gridRef);
  useEffect(() => {
    if (selectedRowKey) focusRow(selectedRowKey);
  }, [selectedRowKey, listQuery.data, focusRow]);

  return (
    <div className="order-master-list__table-wrapper panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      <PanelHeader title="발주 목록" count={rows.length} />
      <div className="order-master-list__table-scroll">
        <DataGrid
          className="order-master-list__table"
          ref={gridRef}
          dataSource={rows}
          showBorders
          allowColumnResizing
          keyExpr={"id"}
          onContentReady={onContentReady}
          showRowLines
          showColumnLines
          selectedRowKeys={selectedRowKey ? [selectedRowKey] : []}
          onRowClick={(e) => {
            const row = e.data as MasterListItem;
            if (row?.id) onRowSelect?.(row);
          }}
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <Selection mode="single" />
          {/* 페이저 없이 스크롤 — 유진선 2026-08-07 "전부 스크롤 방식으로 통일".
              선언이 없으면 DevExtreme 기본값이 20행 페이징이라 페이저가 붙는다 */}
          <Scrolling
            mode="standard"
            showScrollbar="always"
            useNative={true}
            preloadEnabled
          />
          <Paging enabled={false} />
          <Column
            dataField="purchaser"
            caption="매입처"
            alignment="left"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          {/* 발주번호 264 (시안 [1500] 2803:60618), 매입처는 남은 폭 */}
          <Column
            dataField="orderNumber"
            caption="발주번호"
            alignment="center"
            width={264}
          />
        </DataGrid>
      </div>
    </div>
  );
};
