import {
  DataGrid,
  Column,
  LoadPanel,
} from "devextreme-react/data-grid";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import "./styles.scss";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { OrderListItem } from "../../model/types";
import { useFilter } from "@/features/filter";
import { useProdOrderMstListQuery } from "../../api";
import { useTabState } from "@/shared/hooks/useTabState";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";

/*
 * 칸 그리기 · 그리드 옵션은 렌더마다 새로 만들지 않는다 — 새 함수 · 객체면 DevExtreme 가
 * 컬럼이 바뀐 줄 알고 253 행을 모두 다시 그려, 행을 누를 때마다 약 0.9 초 멈춘 뒤에야
 * 작업지시 목록을 불러왔다 (검수3 #63 "dtl 조회해오는거 어려움")
 */
const renderLeftCell = ({ value }: { value?: string }) => (
  <div className="custom-table-cell left">{value}</div>
);
const NO_PAGING = { enabled: false } as const;
const SINGLE_SELECTION = { mode: "single" } as const;

function rowMatchesSearch(row: OrderListItem, term: string): boolean {
  if (!term) return true;
  const hay = row.correspondent?.toLowerCase() ?? "";
  return hay.includes(term);
}

export type OrderListTableProps = {
  /** 수주 물품 qatori tanlanganda — `작업지시등록` uchun */
  onLineSelect?: (row: OrderListItem | null) => void;
  searchText?: string;
};

export const OrderListTable = ({
  onLineSelect,
  searchText = "",
}: OrderListTableProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const [sourceRows, setSourceRows] = useState<OrderListItem[]>([]);
  // 다른 메뉴에 갔다 와도 고른 수주물품이 남는다 (검수3 #29)
  const [selectedRowKeys, setSelectedRowKeys] = useTabState<string[]>(
    "orderLineKeys",
    [],
  );
  const selectedKeyRef = useRef<string | null>(null);
  const filterValues = useFilter((s) => s.values);
  const params = useMemo(
    () => ({
      fm_dt: String(filterValues.start ?? ""),
      to_dt: String(filterValues.end ?? ""),
    }),
    [filterValues.end, filterValues.start],
  );
  const listQuery = useProdOrderMstListQuery(params);

  // 목록이 바뀌면 고른 행은 새 목록에 있을 때만 남긴다 — 탭에 돌아와 같은 목록을 받으면 그대로
  useEffect(() => {
    if (!listQuery.data) return;
    const data = listQuery.data;
    setSourceRows(data);
    setSelectedRowKeys((prev) => prev.filter((key) => data.some((row) => row.id === key)));
  }, [listQuery.data, setSelectedRowKeys]);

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

  useEffect(() => {
    selectedKeyRef.current = selectedRowKeys[0] ?? null;
  }, [selectedRowKeys]);

  useEffect(() => {
    if (!onLineSelect) return;
    const key = selectedRowKeys[0];
    if (key == null) {
      onLineSelect(null);
      return;
    }
    const row = sourceRows.find((r) => r.id === String(key));
    if (!row || row.isNew) {
      onLineSelect(null);
      return;
    }
    onLineSelect(row);
  }, [onLineSelect, selectedRowKeys, sourceRows]);

  const searchTerm = useMemo(
    () => searchText.trim().toLowerCase(),
    [searchText],
  );

  const rows = useMemo(
    () => sourceRows.filter((r) => rowMatchesSearch(r, searchTerm)),
    [sourceRows, searchTerm],
  );
  // 들어오면 첫 수주물품을 골라 작업지시를 바로 보여 준다 (검수3 #69).
  // 탭에 기억한 행이 있으면 그 행을 둔다
  useAutoSelectFirstRow(
    rows,
    selectedRowKeys.length > 0,
    (row) => setSelectedRowKeys([row.id]),
    gridRef,
  );

  const handleSelectionChanged = useCallback(
    (e: { selectedRowKeys: unknown[] }) => {
      const keys = (e.selectedRowKeys ?? []) as string[];
      setSelectedRowKeys(keys);
    },
    [setSelectedRowKeys],
  );

  const handleRowClick = (e: { rowType?: string; key?: unknown }) => {
    if (e.rowType !== "data" || e.key == null) return;
    const key = String(e.key);
    if (selectedKeyRef.current === key) return;
    setSelectedRowKeys([key]);
    gridRef.current?.instance().selectRows([key], false);
  };

  return (
    <div className="order-list-table__wrapper panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      <PanelHeader
        title="수주물품 목록"
        count={
          listQuery.isLoading && sourceRows.length === 0
            ? "…"
            : sourceRows.length
        }
      />
      {listQuery.isError && (
        <p className="order-list-table__table-error" role="alert">
          목록을 불러오지 못했습니다.
        </p>
      )}
      <div className="order-list-table__table-scroll">
        <DataGrid
          className="order-list-table__table"
          ref={gridRef}
          height="100%"
          dataSource={rows}
          keyExpr="id"
          showBorders
          allowColumnResizing
          columnAutoWidth={false}
          paging={NO_PAGING}
          showRowLines
          showColumnLines
          selectedRowKeys={selectedRowKeys}
          selection={SINGLE_SELECTION}
          onSelectionChanged={handleSelectionChanged}
          onRowClick={handleRowClick}
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <LoadPanel enabled={true} showIndicator={true} showPane={true} />
          {/* 폭 (시안 [1401] 3820:49346): 순번 50 · 규격/단위 120 · 수주수량 100 · 비고 300
              고정, 수주번호 ~ 품명 6 개는 남은 폭을 똑같이 나눈다 (≈168, 시안 179.7).
              수주수량은 시안 이후에 추가된 칸 */}
          <Column
            caption="순번"
            alignment="center"
            dataField="turn"
            width={50}
          />
          <Column
            caption="수주번호"
            alignment="center"
            dataField="orderNumber"
          />
          <Column
            caption="수주일자"
            alignment="center"
            dataField="orderDate"
          />
          <Column
            caption="납기일자"
            alignment="center"
            dataField="deliveryDate"
          />
          <Column
            caption="거래처"
            alignment="center"
            dataField="correspondent"
            cellRender={renderLeftCell}
          />
          <Column
            caption="품번"
            alignment="center"
            dataField="productNumber"
          />
          <Column
            caption="품명"
            alignment="center"
            dataField="productName"
            cellRender={renderLeftCell}
          />
          <Column
            caption="규격"
            alignment="center"
            dataField="standard"
            width={120}
            cellRender={renderLeftCell}
          />
          <Column
            caption="수주수량"
            dataField="slItmQty"
            width={100}
            {...numberColumn("quantity")}
          />
          <Column
            caption="단위"
            alignment="center"
            dataField="unit"
            width={120}
          />
          <Column
            caption="비고"
            alignment="center"
            dataField="note"
            width={300}
            cellRender={renderLeftCell}
          />
        </DataGrid>
      </div>
    </div>
  );
};
