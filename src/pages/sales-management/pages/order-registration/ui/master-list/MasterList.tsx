import "./styles.scss";
import {
  DataGrid,
  Column,
  LoadPanel,
  Paging,
  Scrolling,
  Selection,
} from "devextreme-react/data-grid";
import { useEffect, useMemo } from "react";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import { useFilter } from "@/features/filter";
import { DEFAULT_SL_AREA_CD, useSlMstListQuery } from "../../api";
import type { MasterListRowItem } from "../../model/types";

function rowMatchesSearch(row: MasterListRowItem, term: string): boolean {
  if (!term) return true;
  const hay = row.correspondent?.toLowerCase() ?? "";
  return hay.includes(term);
}

type MasterListProps = {
  onRowSelect?: (row: MasterListRowItem) => void;
  searchText?: string;
  /**
   * 선택된 수주 번호. 행 키(`id`)는 목록 순번이라 재조회로 새 수주가 끼어들면
   * 다른 행을 가리키게 된다 — 그래서 수주 번호로 받는다.
   */
  selectedSlRlseNo?: string | null;
  /**
   * 방금 등록한 수주 번호 — 재조회된 목록에 나타나면 그 행을 열어 준다
   * (`onRowSelect`) 그리고 `onPendingHandled` 로 알린다.
   */
  pendingSlRlseNo?: string | null;
  onPendingHandled?: () => void;
  /** 새 수주를 쓰는 중 — 첫 행을 저절로 고르지 않는다 (작성 중인 폼이 사라진다) */
  isAdding?: boolean;
};

export const MasterList = ({
  onRowSelect,
  searchText = "",
  selectedSlRlseNo,
  pendingSlRlseNo,
  onPendingHandled,
  isAdding = false,
}: MasterListProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  const filterValues = useFilter((s) => s.values);
  const params = useMemo(
    () => ({
      fm_dt: String(filterValues.start ?? ""),
      to_dt: String(filterValues.end ?? ""),
      area_cd: DEFAULT_SL_AREA_CD,
    }),
    [filterValues.start, filterValues.end],
  );
  const listQuery = useSlMstListQuery(params);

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
    () => (listQuery.data ?? []).filter((r) => rowMatchesSearch(r, searchTerm)),
    [listQuery.data, searchTerm],
  );

  const selectedRowKey = useMemo(
    () =>
      selectedSlRlseNo
        ? rows.find((r) => r.slRlseNo === selectedSlRlseNo)?.id
        : undefined,
    [rows, selectedSlRlseNo],
  );
  // 들어오면 첫 수주를 골라 상세를 바로 보여 준다 (검수3 #69).
  // 처음 목록이 비어 있다가 등록 중에 채워져도 고르지 않는다 — 작성 중인 폼이 사라진다
  useAutoSelectFirstRow(
    rows,
    Boolean(selectedSlRlseNo) || isAdding,
    onRowSelect,
    gridRef,
  );

  // 등록·수정한 수주를 선택하고 그 행까지 스크롤한다 (2026-10-02 회의:
  // 행이 많으면 저장한 행을 찾을 수 없었다). 재조회 때도 다시 보여 준다.
  const { focusRow, onContentReady } =
    useGridRowFocus<MasterListRowItem>(gridRef);
  useEffect(() => {
    if (!selectedSlRlseNo) return;
    focusRow((r: MasterListRowItem) => r.slRlseNo === selectedSlRlseNo);
  }, [selectedSlRlseNo, listQuery.data, focusRow]);

  // 새 수주는 저장 직후 목록에 아직 없다 — 재조회로 나타나면 그 행을 연다
  useEffect(() => {
    if (!pendingSlRlseNo) return;
    const row = rows.find((r) => r.slRlseNo === pendingSlRlseNo);
    if (!row) return;
    onPendingHandled?.();
    onRowSelect?.(row);
  }, [pendingSlRlseNo, rows, onRowSelect, onPendingHandled]);

  return (
    <div className="master-list__wrapper panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      {/* VER.3 목록 이름 `○○ 목록` (구버전 시안 `수주 등록 마스터 목록`) */}
      <PanelHeader title="수주 목록" count={rows.length} />
      <div className="master-list__table-scroll">
        <DataGrid
          className="master-list__table"
          ref={gridRef}
          dataSource={rows}
          showBorders
          keyExpr="id"
          onContentReady={onContentReady}
          showRowLines
          showColumnLines
          allowColumnResizing
          selectedRowKeys={selectedRowKey != null ? [selectedRowKey] : []}
          onRowClick={(e) => {
            const row = e.data as MasterListRowItem;
            if (row?.slRlseNo) onRowSelect?.(row);
          }}
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <Selection mode="single" />
          {/* 페이저 없이 스크롤 — 유진선 2026-08-07 "전부 스크롤 방식으로 통일" */}
          <Scrolling
            mode="standard"
            showScrollbar="always"
            useNative={true}
            preloadEnabled
          />
          <Paging enabled={false} />
          <LoadPanel enabled showIndicator showPane />
          {/* 칸 폭은 모두 비율 — 목록을 줄이고 늘릴 때 세 칸이 함께 바뀐다. 예전에는
              수주번호 184 · 금액 120 이 고정이라 목록을 줄이면 거래처만 줄어 50px 아래로
              떨어졌다 (검수5 2026-11-20 7번). 비율은 1512 화면 기본 목록(537px)에서
              수주번호 · 9 자리 금액이 잘리지 않게 잡았다. minWidth 는 함께 쓰지 않는다 —
              처음 그릴 때 최소폭에 걸린 칸이 px 로 굳는다 (공지사항 #701) */}
          <Column
            dataField="correspondent"
            caption="거래처"
            alignment="center"
            width="54%"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="orderNumber"
            caption="수주번호"
            alignment="center"
            width="24%"
          />
          {/* 금액 — 목록 API 에 tot_amt 가 생겨(2026-10-15) 시안대로 되살렸다 */}
          <Column
            dataField="amount"
            caption="금액"
            width="22%"
            {...numberColumn("amount")}
          />
        </DataGrid>
      </div>
    </div>
  );
};
