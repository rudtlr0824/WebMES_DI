import {
  DataGrid,
  Column,
  GroupPanel,
  Grouping,
} from "devextreme-react/data-grid";
import { useEffect, useMemo, useRef, useState } from "react";
import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import { printElement } from "@/shared/lib";
import { SL_RESULT_AREA_CD, useSlResultListQuery } from "./api";
import { mapResultItemToRow } from "./model/map";
import "./styles.scss";

function rowMatchesSearch(row: Record<string, unknown>, term: string): boolean {
  if (!term) return true;
  return Object.values(row)
    .map((v) => String(v ?? "").toLowerCase())
    .join(" ")
    .includes(term);
}

export const CurrentStatus = () => {
  const [selectedRow, setSelectedRow] = useState<number | null>(null);
  const [searchText, setSearchText] = useState("");
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs(selectedRow);

  // 기간은 `검색` 을 눌러야 조회 조건이 된다 (FilterGroup 이 그때 values 를 바꾼다)
  const filterValues = useFilter((s) => s.values);
  const params = useMemo(
    () => ({
      fm_dt: String(filterValues.start ?? ""),
      to_dt: String(filterValues.end ?? ""),
      area_cd: SL_RESULT_AREA_CD,
    }),
    [filterValues.start, filterValues.end],
  );
  const listQuery = useSlResultListQuery(params);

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

  const allRows = useMemo(
    () => (listQuery.data ?? []).map(mapResultItemToRow),
    [listQuery.data],
  );

  // 검색어는 조회 조건이 아니라 받은 목록을 바로 거른다 — 지우면 전체로 돌아온다
  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    return allRows.filter((r) => rowMatchesSearch(r, term));
  }, [allRows, searchText]);

  // VER.3: 인쇄를 공통 리본으로 이전.
  // 2차 테스트 요구사항 2026-10-05: 메뉴까지 찍히지 않고 목록만 인쇄한다
  const listRef = useRef<HTMLDivElement>(null);
  useRegisterRibbon([
    { key: "print", onClick: () => printElement(listRef.current) },
  ]);

  return (
    <div className="layout">
      {/* 조회단 (시안 [1302] 3347:51165): `수주일자` [날짜 ~ 날짜] · `검색`.
          기간은 수주현황 API(`/sal/sl/result/list`)의 fm_dt/to_dt 다 (2026-10-15 연결) */}
      <FilterGroup
        mainLabel="수주일자"
        onSearchChange={(v) => setSearchText(v)}
      />
      <main className="container order-status__page">
        <div ref={listRef} className="login-status__table-wrapper panel">
          {/* 리스트 헤더 — 마스터 리스트라 제목 | 전체 N건 + 인쇄
              (유진선 2026-08-05: 남은 12개 화면에도 제목이 기본 포함) */}
          <PanelHeader title="수주현황 목록" count={rows.length} />
          {/* 높이를 주지 않으면 그리드가 행 수만큼 늘어나 패널(overflow hidden)에 잘리고
              스크롤바가 없었다 (검수3 #56, 206건에 5829px). 구매발주현황과 같은 구성 */}
          <div className="table-wrapper">
            <DataGrid
              className="login-status__table grid--grouping"
              ref={gridRef}
              height="100%"
              dataSource={rows}
              showBorders
              keyExpr={"id"}
              showRowLines
              showColumnLines
              selectedRowKeys={[selectedRow]}
              onRowClick={(e) => setSelectedRow(e.data.id)}
              allowColumnResizing
              onContextMenuPreparing={handleContextMenuPreparing}
            >
              {/* 컬럼 그룹화 (2026-08-04 spec, [1002] 로그인현황과 동일) —
                  헤더를 패널로 끌면 그룹 칩이 되고 해당 컬럼은 그리드에서 빠진다 */}
              <GroupPanel visible />
              <Grouping contextMenuEnabled expandMode="rowClick" />
              {/* 폭 (시안 [1302] 3347:51165): 단위 · 수량 100, 비고 200 만 고정하고 나머지
                  11 개는 남은 폭을 똑같이 나눈다 (≈118, 시안 118~120). 단위는 시안 50 이지만
                  머리글 필터 아이콘에 글자가 겹쳐 수주등록 [1301] 처럼 100 */}
              <Column
                dataField="orderNumber"
                caption="수주번호"
                alignment="center"
              />
              <Column
                dataField="orderReceiptDate"
                caption="수주일자"
                alignment="center"
              />
              <Column
                dataField="dueDate"
                caption="납기일"
                alignment="center"
              />
              <Column
                dataField="correspondent"
                caption="거래처"
                alignment="center"
                cellRender={({ value }) => (
                  <div className="custom-table-cell left">{value}</div>
                )}
              />
              <Column
                dataField="productNumber"
                caption="품번"
                alignment="center"
              />
              <Column
                dataField="productName"
                caption="품명"
                alignment="center"
                cellRender={({ value }) => (
                  <div className="custom-table-cell left">{value}</div>
                )}
              />
              <Column
                dataField="standard"
                caption="규격"
                alignment="center"
                cellRender={({ value }) => (
                  <div className="custom-table-cell left">{value}</div>
                )}
              />
              <Column
                dataField="unit"
                caption="단위"
                alignment="center"
                width={100}
              />
              <Column
                dataField="quantity"
                caption="수량"
                width={100}
                {...numberColumn("quantity")}
              />
              <Column
                dataField="unitPrice"
                caption="단가"
                {...numberColumn("price")}
              />
              <Column
                dataField="supplyPrice"
                caption="공급가"
                {...numberColumn("amount")}
              />
              <Column
                dataField="surtax"
                caption="부가세"
                {...numberColumn("amount")}
              />
              <Column
                dataField="total"
                caption="합계"
                {...numberColumn("amount")}
              />
              <Column
                dataField="note"
                caption="비고"
                alignment="center"
                width={200}
                cellRender={({ value }) => (
                  <div className="custom-table-cell left">{value}</div>
                )}
              />
            </DataGrid>
          </div>
        </div>
      </main>
    </div>
  );
};
