import { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import { DateBox, TextBox } from "devextreme-react";
import { toast } from "sonner";
import { FilterGroup } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { ResizableLayout, Select } from "@/shared";
import {
  usePurCalClzCloseMutation,
  usePurCalClzDtlListQuery,
  usePurCalClzMstListQuery,
} from "./api";
import type { PurCalClzFlag } from "./api";
import { mapDtlItemToRow, mapMstItemToRow, toCloseItem } from "./model/map";
import type { SettlementMasterRow } from "./model/types";
import { SupplierList } from "./ui/supplier-list/Table";
import { PurchaseDetail } from "./ui/purchase-detail/Table";
import "./styles.scss";
import { extractApiErrorMessage } from "@/shared/lib";
import { useTabState } from "@/shared/hooks/useTabState";

const ALL = "";

/**
 * 마감유무 — 2026-08-26 배포로 서버의 `clz_flg` 가 되었다. `Y`(마감분)와
 * `N`(미마감분)은 같은 매입처를 서로 다른 금액으로 돌려주므로 `전체` 는
 * 만들 수 없다. 조회 조건이므로 `검색` 을 눌러야 반영된다.
 */
const CLOSED_OPTIONS: { label: string; value: PurCalClzFlag }[] = [
  { label: "미마감", value: "N" },
  { label: "마감", value: "Y" },
];

/** 쓰기 응답의 성공 코드 — 실패도 HTTP 200 + rtn_cd/rtn_msg 로 온다 */
const SUCCESS_CODES = new Set(["", "0", "00", "0000", "OK", "S", "SUCCESS"]);
const isSuccessCode = (code?: string) =>
  SUCCESS_CODES.has(
    String(code ?? "")
      .trim()
      .toUpperCase(),
  );

/** 필터의 `2025-01` → API 의 정산년월 `202501` */
const toYearMonth = (value: string): string => value.replace("-", "");

function rowMatchesSearch(row: SettlementMasterRow, term: string): boolean {
  if (!term) return true;
  return [row.customer, row.customerCode]
    .join(" ")
    .toLowerCase()
    .includes(term);
}

export const PurchaseSettlementClosing = () => {
  // 조건 · 고른 행은 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10).
  // 이 화면의 검색칸은 FilterGroup 것이 아니라 따로 기억한다
  // 마감년월은 조회 파라미터라 `검색` 을 눌러야 반영된다 — 입력값과 적용값을 나눈다
  const [yearMonthDraft, setYearMonthDraft] = useTabState("yearMonthDraft", () =>
    dayjs().format("YYYY-MM"),
  );
  const [yearMonth, setYearMonth] = useTabState("yearMonth", yearMonthDraft);
  // 거래처 · 검색어는 조회 파라미터가 아니라 화면 필터다 — 그래도 `검색` 을 눌러야
  // 목록에 반영한다 (검수3 #78 · 2026-11-05: 조회 조건은 모두 검색 버튼으로)
  const [customerDraft, setCustomerDraft] = useTabState("customerDraft", ALL);
  const [customer, setCustomer] = useTabState("customer", ALL);
  // 마감유무는 조회 파라미터라 마감년월과 함께 `검색` 에서 반영된다
  const [closedFlagDraft, setClosedFlagDraft] = useTabState<PurCalClzFlag>("closedFlagDraft", "N");
  const [closedFlag, setClosedFlag] = useTabState<PurCalClzFlag>("closedFlag", closedFlagDraft);
  const [searchDraft, setSearchDraft] = useTabState("searchDraft", "");
  const [searchText, setSearchText] = useTabState("searchText", "");
  const [selectedRow, setSelectedRow] = useTabState<SettlementMasterRow | null>(
    "selectedRow",
    null,
  );
  const [checkedDetailKeys, setCheckedDetailKeys] = useState<string[]>([]);

  const fmDt = toYearMonth(yearMonth);
  const masterQuery = usePurCalClzMstListQuery({
    fm_dt: fmDt,
    clz_flg: closedFlag,
  });
  const detailQuery = usePurCalClzDtlListQuery(
    selectedRow
      ? {
          co_no: selectedRow.customerCode,
          fm_dt: fmDt,
          clz_flg: closedFlag,
        }
      : null,
  );

  const closeMutation = usePurCalClzCloseMutation();

  const allMasterRows = useMemo(
    () => (masterQuery.data ?? []).map(mapMstItemToRow),
    [masterQuery.data],
  );

  // 거래처 콤보는 조회 결과에서 만든다 — 매입처 목록 API 가 따로 없다 ([1505] 와 같은 방식)
  const customerOptions = useMemo(() => {
    const names = Array.from(
      new Set(allMasterRows.map((r) => r.customer).filter(Boolean)),
    ).sort();
    return [
      { label: "전체", value: ALL },
      ...names.map((n) => ({ label: n, value: n })),
    ];
  }, [allMasterRows]);

  const searchTerm = useMemo(
    () => searchText.trim().toLowerCase(),
    [searchText],
  );
  const masterRows = useMemo(
    () =>
      allMasterRows
        .filter((r) => (customer ? r.customer === customer : true))
        .filter((r) => rowMatchesSearch(r, searchTerm)),
    [allMasterRows, customer, searchTerm],
  );

  const detailRows = useMemo(
    () => (detailQuery.data ?? []).map(mapDtlItemToRow),
    [detailQuery.data],
  );

  // 고른 행이 필터에서 빠지거나 년월이 바뀌면 선택을 놓는다. 목록을 받기 전에는
  // 건드리지 않는다 — 빈 목록으로 보면 탭에 기억한 선택이 돌아오자마자 지워진다
  useEffect(() => {
    if (!selectedRow || !masterQuery.data) return;
    if (!masterRows.some((r) => r.id === selectedRow.id)) {
      setSelectedRow(null);
      setCheckedDetailKeys([]);
    }
  }, [masterRows, selectedRow, masterQuery.data]);

  const handleSelectRow = (row: SettlementMasterRow) => {
    setSelectedRow(row);
    setCheckedDetailKeys([]);
  };

  /**
   * 리본 `마감` / `마감취소` — 2026-08-26 배포로 둘 다 `POST /pur/cal/clz/close`
   * 하나로 처리한다. 체크한 입고검수 상세를 `items` 로 보내고 `clz_flg` 로
   * 마감(`Y`)·마감취소(`N`)를 가른다 (취소는 `fm_dt` 를 생략한다).
   */
  const runClose = (flag: "Y" | "N") => {
    const targets = detailRows.filter((r) => checkedDetailKeys.includes(r.id));
    if (targets.length === 0) return;
    const isClose = flag === "Y";

    closeMutation.mutate(
      {
        ...(isClose ? { fm_dt: fmDt } : {}),
        clz_flg: flag,
        items: targets.map(toCloseItem),
      },
      {
        onSuccess: (result) => {
          if (isSuccessCode(result?.rtn_cd)) {
            toast.success(isClose ? "마감되었습니다" : "마감이 취소되었습니다");
            setCheckedDetailKeys([]);
          } else {
            toast.error(
              result?.rtn_msg ||
                (isClose ? "마감에 실패했습니다." : "마감 취소에 실패했습니다."),
            );
          }
        },
        onError: (error) =>
          toast.error(
            extractApiErrorMessage(
              error,
              isClose ? "마감에 실패했습니다." : "마감 취소에 실패했습니다.",
            ),
          ),
      },
    );
  };

  // 시안 리본: 마감 · 마감취소 · 인쇄 — 기본 7종에 없는 동작이라 화면 고유 버튼.
  // 세 버튼 모두 58 폭, 간격 8 (6425:91392) — 간격은 styles.scss
  useRegisterRibbon([
    {
      key: "custom",
      id: "settlementClose",
      label: "마감",
      disabled: checkedDetailKeys.length === 0 || closeMutation.isPending,
      onClick: () => runClose("Y"),
    },
    {
      key: "custom",
      id: "settlementCancel",
      // 줄바꿈 위치는 시안 그대로 (마감 / 취소)
      label: "마감\n취소",
      disabled: checkedDetailKeys.length === 0 || closeMutation.isPending,
      onClick: () => runClose("N"),
    },
    { key: "print", onClick: () => window.print() },
  ]);

  // `검색` · Enter — 고른 조건을 한꺼번에 목록에 반영한다
  const applyFilters = () => {
    setYearMonth(yearMonthDraft);
    setClosedFlag(closedFlagDraft);
    setCustomer(customerDraft);
    setSearchText(searchDraft);
  };

  return (
    <div className="layout settlement-closing-page">
      {/*
       * 시안(6425:91220)의 조건 영역은 2열 × 2행이다 —
       * 왼쪽: 마감년월 / 마감유무 (입력칸 127), 오른쪽: 거래처 / 검색 (입력칸 270).
       * FilterGroup 의 기본 `검색` 은 항상 마지막 줄을 통째로 쓰기 때문에
       * 오른쪽 열 아래칸에 넣을 수 없다 — 그래서 여기서는 끄고,
       * 같은 `.filter__search` 스타일을 쓰고, 공통 검색칸처럼 Enter · `검색` 에서
       * 반영하고 지우면 바로 전체로 되돌린다.
       */}
      <FilterGroup
        startDate={false}
        endDate={false}
        search={false}
        onSearchClick={applyFilters}
      >
        <div className="settlement__filter-col">
          <div className="settlement__filter-field">
            <span className="filter__label">마감년월</span>
            {/* 정산년월은 년월 단위 — 달력을 월까지만 연다 */}
            <DateBox
              width={127}
              displayFormat="yyyy-MM"
              useMaskBehavior
              calendarOptions={{ maxZoomLevel: "year" }}
              value={yearMonthDraft}
              onValueChange={(val) =>
                setYearMonthDraft(dayjs(val as Date).format("YYYY-MM"))
              }
            />
          </div>
          <div className="settlement__filter-field">
            <span className="filter__label">마감유무</span>
            <Select
              className="settlement__closed"
              data={CLOSED_OPTIONS}
              value={closedFlagDraft}
              onChange={(next) => setClosedFlagDraft(next as PurCalClzFlag)}
            />
          </div>
        </div>
        <div className="settlement__filter-col">
          <div className="settlement__filter-field">
            <span className="filter__label">거래처</span>
            <Select
              className="settlement__customer"
              data={customerOptions}
              value={customerDraft}
              onChange={setCustomerDraft}
              placeholder="전체"
            />
          </div>
          <div className="settlement__filter-field">
            <span className="filter__label">검색</span>
            <TextBox
              className="filter__search settlement__search"
              value={searchDraft}
              showClearButton
              valueChangeEvent="input"
              onValueChange={(val) => {
                const text = String(val ?? "");
                setSearchDraft(text);
                if (text === "") setSearchText("");
              }}
              onEnterKey={applyFilters}
            />
          </div>
        </div>
      </FilterGroup>
      <main className="container settlement-closing">
        {/* 기존 화면은 매입처 리스트(좌) / 매입내역(우) 2단 — 스플리터로 함께 리사이즈 */}
        <ResizableLayout
          axis="x"
          first={
            <SupplierList
              rows={masterRows}
              loading={masterQuery.isFetching}
              selectedRowKey={selectedRow?.id ?? null}
              onRowSelect={handleSelectRow}
            />
          }
          second={
            <PurchaseDetail
              rows={detailRows}
              loading={detailQuery.isFetching}

              selectedRowKeys={checkedDetailKeys}
              onSelectionChange={setCheckedDetailKeys}
            />
          }
          initialRatio={0.5}
          minFirstSize={320}
          minSecondSize={320}
        />
      </main>
    </div>
  );
};
