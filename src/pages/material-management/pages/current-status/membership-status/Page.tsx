import { useEffect, useMemo, useState } from "react";
import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { Select } from "@/shared";
import {
  mapInaudTmpHistoryItem,
  useInaudTmpHistoryQuery,
  type InaudTmpHistoryRow,
} from "@/entities/inaud";
import { MembershipStatusTable } from "./ui/Table";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

const ALL = "";

/** 검색어는 조회 조건이 아니라 받은 목록을 바로 거른다 — 지우면 전체로 돌아온다 */
function rowMatchesSearch(row: InaudTmpHistoryRow, term: string): boolean {
  if (!term) return true;
  return [
    row.subscriptionDate,
    row.stockNumber,
    row.correspondent,
    row.productNumber,
    row.productName,
    row.standard,
    row.storage,
    row.seqNumber,
    row.note,
  ]
    .join(" ")
    .toLowerCase()
    .includes(term);
}

/**
 * [1611] 가입고현황 — 김경식 2026-10-16: [1600] 품목 가입고 > 가입고 내역과 같은 API
 * (`GET /inaud/tmp/history`)와 같은 필드로, 앞의 체크박스만 빼고 그린다.
 * 예전에는 목업 두 줄과 옛 시안 컬럼(분류 · 수주번호 · 수주 거래처 …)이었다.
 * 조회단도 가입고 내역 팝업과 같이 기간 + 거래처, 그리고 목록 검색.
 */
export const MembershipStatus = () => {
  // VER.3: 인쇄를 공통 리본으로 이전
  useRegisterRibbon([{ key: "print", onClick: () => window.print() }]);

  const filterValues = useFilter((s) => s.values);
  const historyQuery = useInaudTmpHistoryQuery(
    String(filterValues.start ?? ""),
    String(filterValues.end ?? ""),
  );
  const allRows = useMemo(
    () => (historyQuery.data ?? []).map(mapInaudTmpHistoryItem),
    [historyQuery.data],
  );

  /** 거래처 콤보는 조회 결과에서 만든다 — 가입고 내역 팝업과 같은 방식 */
  // 고른 거래처는 `검색` 을 눌러야 목록에 반영된다 (2026-11-05: 조회 조건은 모두 검색 버튼으로)
  const [customerDraft, setCustomerDraft] = useTabState("customerDraft", ALL);
  const [customer, setCustomer] = useTabState("customer", ALL);
  const customerOptions = useMemo(() => {
    const names = Array.from(
      new Set(allRows.map((r) => r.customer).filter(Boolean)),
    ).sort();
    return [
      { label: "전체", value: ALL },
      ...names.map((n) => ({ label: n, value: n })),
    ];
  }, [allRows]);

  // 기간을 바꿔 고른 거래처가 목록에서 빠지면 전체로 되돌린다. 목록을 다 받은 뒤에만
  // 본다 — 받는 중의 빈 목록을 보고 지우면, 탭에 돌아올 때마다 기억한 거래처가 사라진다
  useEffect(() => {
    if (historyQuery.isFetching || !historyQuery.isSuccess) return;
    if (customer && !customerOptions.some((o) => o.value === customer)) {
      setCustomer(ALL);
    }
    if (
      customerDraft &&
      !customerOptions.some((o) => o.value === customerDraft)
    ) {
      setCustomerDraft(ALL);
    }
  }, [
    customer,
    customerDraft,
    customerOptions,
    historyQuery.isFetching,
    historyQuery.isSuccess,
    setCustomer,
    setCustomerDraft,
  ]);

  const [searchText, setSearchText] = useState("");
  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    return allRows
      .filter((r) => (customer ? r.customer === customer : true))
      .filter((r) => rowMatchesSearch(r, term));
  }, [allRows, customer, searchText]);

  return (
    <div className="layout">
      <FilterGroup
        mainLabel="가입고일자"
        onSearchChange={(value) => setSearchText(value)}
        onSearchClick={() => setCustomer(customerDraft)}
      >
        <div className="membership-status__filter-field">
          <span className="filter__label">거래처</span>
          <Select
            className="membership-status__customer"
            data={customerOptions}
            value={customerDraft}
            onChange={setCustomerDraft}
            placeholder="전체"
            loading={historyQuery.isFetching}
          />
        </div>
      </FilterGroup>
      <main className="container membership-status">
        <MembershipStatusTable rows={rows} loading={historyQuery.isFetching} />
      </main>
    </div>
  );
};
