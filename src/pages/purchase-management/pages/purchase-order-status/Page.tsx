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
import {
  filterRowsBySearch,
  toCodeOptions,
  withLeadingOption,
} from "@/shared/utils";
import { useCoCallListQuery } from "@/pages/purchase-management/pages/purchase-order-registration/api";
import { usePurOrdResultListQuery } from "./api";
import { mapResultItemToRow } from "./model/map";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

export const PurchaseOrderStatus = () => {
  // 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10)
  const [selectedRow, setSelectedRow] = useTabState<string | null>("selectedRow", null);
  // 조회단 `검색` — `검색` · Enter 에서 목록에 반영, 지우면 바로 전체 (검수3 #66)
  const [searchText, setSearchText] = useState("");
  // 조회단 `매입처` — `검색` 을 눌러야 조회 조건이 된다 (검수3 #75)
  const [supplierDraft, setSupplierDraft] = useTabState("supplierDraft", "");
  const [supplier, setSupplier] = useTabState("supplier", "");
  const suppliersQuery = useCoCallListQuery();
  const supplierOptions = useMemo(
    () =>
      withLeadingOption(
        toCodeOptions(suppliersQuery.data ?? [], { code: "coNo", name: "coNm" }),
        { label: "전체", value: "" },
      ),
    [suppliersQuery.data],
  );
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  // VER.3: 인쇄를 공통 리본으로 이전
  useRegisterRibbon([{ key: "print", onClick: () => window.print() }]);

  const filterValues = useFilter((s) => s.values);
  const params = useMemo(
    () => ({
      fm_dt: String(filterValues.start ?? ""),
      to_dt: String(filterValues.end ?? ""),
      // 다른 화면과 동일하게 본사 기준 (PPT 예시도 001)
      area_cd: "001",
      ...(supplier ? { pur_co_cd: supplier } : {}),
    }),
    [filterValues.start, filterValues.end, supplier],
  );
  const listQuery = usePurOrdResultListQuery(params);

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
      filterRowsBySearch(
        (listQuery.data ?? []).map(mapResultItemToRow),
        searchText,
        [
          "purchaseOrderNumber",
          "category",
          "correspondent",
          "productNumber",
          "productName",
          "standard",
          "itemNote",
        ],
      ),
    [listQuery.data, searchText],
  );

  return (
    <div className="layout">
      {/* 조회 기간 이름 — 2026-08-27 PPT 2쪽에서 `작성일자` → `수주일자` 로 바꿨지만, 목록은
          발주이고 기간도 발주 기준이라 [1500] 구매발주등록과 같은 `발주일자` 로 맞춘다
          (시안 [1501] 2803:61785 `발주 기간`, VER.3 audit 2026-10-15) */}
      {/* 윗줄 발주일자 · 검색, 아랫줄 매입처 — [1505] 거래처별 매입현황과 같은 배치 */}
      <FilterGroup
        className="filter--search-beside-dates"
        mainLabel="발주일자"
        startDate={true}
        endDate={true}
        select={false}
        onSearchChange={setSearchText}
        onSearchClick={() => setSupplier(supplierDraft)}
      >
        <div className="filter__second-row">
          <span className="filter__label">매입처</span>
          <Select
            className="filter__second-row-select"
            data={supplierOptions}
            value={supplierDraft}
            onChange={(value) => setSupplierDraft(String(value ?? ""))}
            placeholder="전체"
            loading={suppliersQuery.isFetching}
          />
        </div>
      </FilterGroup>
      <main className="container order-status__page">
        <div className="panel">
          {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄 */}
          <PanelHeader title="구매발주현황 목록" count={rows.length} />
          <div className="table-wrapper">
            <DataGrid
              className="login-status__table grid--grouping"
              ref={gridRef}
              // 행이 많아도 패널 밖으로 넘치지 않고 그리드 안에서 스크롤한다
              height="100%"
              dataSource={rows}
              keyExpr="id"
              showBorders
              showRowLines
              allowColumnResizing
              showColumnLines
              selectedRowKeys={selectedRow ? [selectedRow] : []}
              onRowClick={(e) => setSelectedRow(String(e.key))}
              onContextMenuPreparing={handleContextMenuPreparing}
            >
              {/* 컬럼 그룹화 (2026-08-04 spec, [1002] 로그인현황과 동일) */}
              <GroupPanel visible />
              <Grouping contextMenuEnabled expandMode="rowClick" />
              {/* 가운데 정렬 칸은 머리글 필터 아이콘 자리를 양쪽에 비워 두어
                  글자 앞뒤로 약 51px 이 빠진다 — 두 글자 머리글(분류 · 단위 ·
                  통화 · 완료)은 80, 네 글자(발주수량 · 발주잔량)는 100 이상이어야
                  `분…` 처럼 잘리지 않는다 (10-06 테스트).
                  폭 (시안 [1501] 2803:61785): 발주번호 140 (시안 131.9 — 숫자 폭이 달라
                  `P261008-0004-03` 이 119 + 여백 16 이라 132 에서 잘렸다) · 납기일 100 ·
                  두 글자 칸 80 고정, 나머지 11 개는 남은 폭을 똑같이 나눈다 (≈103.8).
                  예전 minWidth 합이 1730 이라 1920 에서 가로 스크롤이 생겼다.
                  숫자 칸은 numberColumn (머리글 가운데, 값 오른쪽, 쉼표) */}
              <Column
                dataField="purchaseOrderNumber"
                caption="발주번호"
                alignment="center"
                width={140}
              />
              {/* 발주일 — 유진선 11-04 [1501] 추가 (7541:45433). 시안에는 발주일만
                  있고 납기일이 없지만 납기일은 그대로 둔다 */}
              <Column
                dataField="orderDate"
                caption="발주일"
                alignment="center"
                width={100}
              />
              <Column
                dataField="dueDate"
                caption="납기일"
                alignment="center"
                width={100}
              />
              <Column
                dataField="category"
                caption="분류"
                alignment="center"
                width={80}
              />
              <Column
                dataField="correspondent"
                caption="거래처명"
                alignment="left"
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
                dataField="unit"
                caption="단위"
                alignment="center"
                width={80}
              />
              <Column
                dataField="orderQuantity"
                caption="발주수량"
                {...numberColumn("quantity")}
              />
              <Column
                dataField="remainingQuantity"
                caption="발주잔량"
                {...numberColumn("quantity")}
              />
              <Column
                dataField="currency"
                caption="통화"
                alignment="center"
                width={80}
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
                dataField="amount"
                caption="금액"
                {...numberColumn("amount")}
              />
              <Column
                dataField="itemNote"
                caption="품목비고"
                alignment="left"
                cellRender={({ value }) => (
                  <div className="custom-table-cell left">{value}</div>
                )}
              />
              {/* 완료 — 시안 [1501] 마지막 칸. 발주 마감 여부 `pur_clz_flg` (Y/N) */}
              <Column
                dataField="closed"
                caption="완료"
                alignment="center"
                width={80}
              />
            </DataGrid>
          </div>
        </div>
      </main>
    </div>
  );
};
