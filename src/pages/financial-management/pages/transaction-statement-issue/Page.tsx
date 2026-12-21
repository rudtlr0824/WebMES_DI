import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { FilterGroup, useFilter } from "@/features/filter";
import { Select } from "@/shared";
import { extractApiErrorMessage } from "@/shared/lib";
import { useRegisterRibbon } from "@/features/ribbon";
import { useTradeStatementList } from "@/entities/trade-statement";
import { useCoCallListQuery } from "./api/co-call";
import { matchesSearch, toTradeStatementRow } from "./model/map";
import { TransactionStatementTable } from "./ui/Table";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

/**
 * [1201] 거래명세서 발행 — `GET /sal/trd/stmt/list` (2026-10-22 연결, 노션
 * [영업관리 신규메뉴 개발 확인건] 1. 거래명세서 발행 조회).
 * 출고일자 기간 · 거래처는 `검색` 을 눌러야 걸리고, `검색` 칸 글자는 받은 목록을 바로 거른다.
 * 한 줄 = 판매출고 상세 한 건 (출고번호 + 출고순번).
 */
export const TransactionStatementIssue = () => {
  // 목록에서 체크박스를 골라야 "거래명세서 발행" 이 활성화된다
  // (디자이너 2026-07-28: "체크박스 클릭 → 선택된 항목에 대해 거래명세서 발행")
  const [hasSelection, setHasSelection] = useState(false);
  const [searchText, setSearchText] = useState("");
  // 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10)
  const [customer, setCustomer] = useTabState("customer", "");
  const [appliedCustomer, setAppliedCustomer] = useTabState("appliedCustomer", "");
  const filterValues = useFilter((s) => s.values);

  const customersQuery = useCoCallListQuery();
  const customerOptions = useMemo(
    () => [
      { label: "전체", value: "" },
      ...(customersQuery.data ?? [])
        .filter((c) => c.coNo)
        .map((c) => ({ label: c.coNm || String(c.coNo), value: String(c.coNo) })),
    ],
    [customersQuery.data],
  );

  const listQuery = useTradeStatementList({
    fmDt: String(filterValues.start ?? ""),
    toDt: String(filterValues.end ?? ""),
    ...(appliedCustomer ? { coNo: appliedCustomer } : {}),
  });
  const allRows = useMemo(
    () => (listQuery.data ?? []).map(toTradeStatementRow),
    [listQuery.data],
  );
  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    return term ? allRows.filter((row) => matchesSearch(row, term)) : allRows;
  }, [allRows, searchText]);

  useEffect(() => {
    if (listQuery.isError) {
      toast.error(
        extractApiErrorMessage(listQuery.error, "거래명세서 목록을 불러오지 못했습니다."),
      );
    }
  }, [listQuery.isError, listQuery.error]);

  // VER.3 [1201] — 화면 고유 버튼 "거래명세서 발행" 은 인쇄 왼쪽, 아이콘 없이 텍스트만.
  // 발행 = 고른 줄의 인쇄 화면을 여는 것뿐인데(DB 저장 없음), 인쇄 화면 연동은
  // 백엔드에서 따로 진행 예정이라 아직 동작은 없다 (노션 2026-10-19)
  useRegisterRibbon([
    {
      key: "custom",
      id: "issue-statement",
      // 줄바꿈 위치는 Figma 시안 그대로 (거래 / 명세서 발행)
      label: "거래\n명세서 발행",
      // 58px 에 들어가지 않아 96px 타일 (디자이너 2026-07-28)
      wide: true,
      disabled: !hasSelection,
      onClick: () => {},
    },
    { key: "print", onClick: () => window.print() },
  ]);

  return (
    <div className="layout">
      <FilterGroup
        className="transaction-statement-filter"
        mainLabel="출고일자"
        onSearchChange={setSearchText}
        onSearchClick={() => setAppliedCustomer(customer)}
      >
        {/* 아랫줄 `거래처` — 검색은 리본 공통 검색칸이 윗줄 오른쪽에 둔다 (styles.scss) */}
        <div className="bom-registration__filter">
          <div className="bom-select__wrapper">
            <span className="bom-select__label">거래처</span>
            <Select
              className="bom-filter__select"
              data={customerOptions}
              value={customer}
              onChange={setCustomer}
            />
          </div>
        </div>
      </FilterGroup>
      <main className="container transaction-statement">
        <TransactionStatementTable
          rows={rows}
          isFetching={listQuery.isFetching}
          onSelectionChange={setHasSelection}
        />
      </main>
    </div>
  );
};
