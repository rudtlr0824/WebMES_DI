import {
  DataGrid,
  Column,
  GroupPanel,
  Grouping,
} from "devextreme-react/data-grid";
import { useEffect, useMemo, useState } from "react";
import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, Select, numberColumn } from "@/shared";
import { toCodeOptions } from "@/shared/utils/code-options";
import { useCoCallListQuery, usePurCoStatusListQuery } from "./api";
import { mapStatusItemToRow } from "./model/map";
import type { PurchaseStatusRow } from "./model/types";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

const ALL = "";

/** API 는 년월(YYYYMM) 만 받는다 — 필터가 주는 YYYY-MM-DD 를 잘라 쓴다 */
const toYearMonth = (value: unknown): string =>
  String(value ?? "")
    .slice(0, 7)
    .replace("-", "");

function rowMatchesSearch(row: PurchaseStatusRow, term: string): boolean {
  if (!term) return true;
  return [
    row.customer,
    row.productNumber,
    row.productName,
    row.standard,
    row.receiptDate,
  ]
    .join(" ")
    .toLowerCase()
    .includes(term);
}

export const PurchaseStatusByCustomer = () => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const [searchText, setSearchText] = useState("");
  // 거래처는 `검색` 을 눌러야 목록에 반영된다 — 고른 값(draft)과 적용값을 나눠 둔다
  // (검수3 #78 · 2026-11-05: 조회 조건은 모두 검색 버튼으로)
  // 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10)
  const [customerDraft, setCustomerDraft] = useTabState("customerDraft", ALL);
  const [customer, setCustomer] = useTabState("customer", ALL);

  useRegisterRibbon([{ key: "print", onClick: () => window.print() }]);

  const filterValues = useFilter((s) => s.values);
  const params = useMemo(
    () => ({
      fm_dt: toYearMonth(filterValues.start),
      to_dt: toYearMonth(filterValues.end),
    }),
    [filterValues.start, filterValues.end],
  );
  const listQuery = usePurCoStatusListQuery(params);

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
    () => (listQuery.data ?? []).map(mapStatusItemToRow),
    [listQuery.data],
  );

  // 거래처 옵션은 조회 결과가 아니라 전용 API 에서 온다 (유진선 2026-08-19).
  // 조회 API 에는 거래처 파라미터가 없어 거르는 일은 화면이 맡는다 — 검색어도 같다.
  const customersQuery = useCoCallListQuery();
  const customerOptions = useMemo(
    () => [
      // A안 콤보는 코드/코드명 두 컬럼이라 `전체` 도 코드명 자리에 글자를 넣어 준다
      { label: "전체", value: ALL, code: "", name: "전체" },
      ...toCodeOptions(customersQuery.data, { code: "coNo", name: "coNm" }),
    ],
    [customersQuery.data],
  );

  const searchTerm = useMemo(
    () => searchText.trim().toLowerCase(),
    [searchText],
  );
  const rows = useMemo(
    () =>
      allRows
        .filter((r) => (customer ? r.customerCode === customer : true))
        .filter((r) => rowMatchesSearch(r, searchTerm)),
    [allRows, customer, searchTerm],
  );

  return (
    <div className="layout">
      {/* 시안(6425:91480): 윗줄 `일자` [기간] · `검색` [270], 아랫줄 `거래처` [270] — styles.scss */}
      <FilterGroup
        className="purchase-status-filter"
        mainLabel="일자"
        onSearchChange={(value) => setSearchText(value)}
        onSearchClick={() => setCustomer(customerDraft)}
      >
        <div className="purchase-status__filter-field">
          <span className="filter__label">거래처</span>
          <Select
            className="purchase-status__customer"
            data={customerOptions}
            value={customerDraft}
            onChange={setCustomerDraft}
            placeholder="전체"
            loading={customersQuery.isFetching}
          />
        </div>
      </FilterGroup>
      <main className="container purchase-status__page">
        <div className="panel">
          {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄 */}
          <PanelHeader title="거래처별 매입현황 목록" count={rows.length} />
          <div className="table-wrapper">
            <DataGrid
              className="purchase-status__table grid--grouping"
              ref={gridRef}
              // 행이 많아도 패널 밖으로 넘치지 않고 그리드 안에서 스크롤한다
              height="100%"
              dataSource={rows}
              keyExpr="id"
              showBorders
              showRowLines
              showColumnLines
              allowColumnResizing
              onContextMenuPreparing={handleContextMenuPreparing}
            >
              {/* 컬럼 그룹화 — 현황 화면 공통 (2026-08-04 spec) */}
              <GroupPanel visible />
              <Grouping contextMenuEnabled expandMode="rowClick" />
              {/*
                컬럼 정렬 — 2026-08-27 구매관리 PPT 6쪽
                왼쪽: 거래처 / 품명 / 규격   가운데: 품번(코드성) / 입고일자
                오른쪽: 입고수량 / 입고단가 / 입고금액(수량·금액) — numberColumn 으로
                머리글은 가운데, 값은 오른쪽 + 쉼표 (cellRender 는 format 을 건너뛰었다)
              */}
              {/* 2-test 틀고정 — 가로로 스크롤해도 거래처가 보이게 */}
              <Column
                dataField="customer"
                caption="거래처"
                alignment="left"
                minWidth={160}
                fixed
                fixedPosition="left"
                cellRender={({ value }) => (
                  <div className="custom-table-cell left">{value}</div>
                )}
              />
              <Column
                dataField="productNumber"
                caption="품번"
                alignment="center"
                minWidth={140}
              />
              <Column
                dataField="productName"
                caption="품명"
                alignment="left"
                minWidth={140}
                cellRender={({ value }) => (
                  <div className="custom-table-cell left">{value}</div>
                )}
              />
              <Column
                dataField="standard"
                caption="규격"
                alignment="left"
                minWidth={140}
                cellRender={({ value }) => (
                  <div className="custom-table-cell left">{value}</div>
                )}
              />
              <Column
                dataField="receiptDate"
                caption="입고일자"
                alignment="center"
                minWidth={130}
              />
              <Column
                dataField="receiptQuantity"
                caption="입고수량*"
                minWidth={130}
                {...numberColumn("quantity")}
              />
              <Column
                dataField="unitPrice"
                caption="입고단가"
                minWidth={130}
                {...numberColumn("price")}
              />
              <Column
                dataField="amount"
                caption="입고금액"
                minWidth={130}
                {...numberColumn("amount")}
              />
            </DataGrid>
          </div>
        </div>
      </main>
    </div>
  );
};
