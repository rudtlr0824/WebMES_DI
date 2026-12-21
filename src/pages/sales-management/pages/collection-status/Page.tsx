import { useEffect, useMemo, useRef } from "react";
import { DateBox, TextBox } from "devextreme-react";
import dayjs from "dayjs";
import { toast } from "sonner";
import { FilterGroup } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { ResizableLayout, Select } from "@/shared";
import { extractApiErrorMessage, printElement } from "@/shared/lib";
import { filterRowsBySearch } from "@/shared/utils";
import { useSysCodeByClass } from "@/entities/sys-code";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import {
  useCltStatusCoMonthList,
  useCltStatusHistory,
  useCltStatusOrderList,
  useCltStatusSummary,
} from "@/entities/collection";
import { useCoCallListQuery } from "./api/co-call";
import {
  initialConditions,
  toCustomerRows,
  toCustomerTotals,
  toHistoryRows,
  toOrderRows,
  toSummaryView,
  type StatusConditions,
} from "./model/rows";
import { SummaryCards } from "./ui/SummaryCards";
import { CustomerSummaryPanel } from "./ui/CustomerSummaryPanel";
import { OrderStatusPanel } from "./ui/OrderStatusPanel";
import { HistoryPanel } from "./ui/HistoryPanel";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

/** 영업지역 — 시스템 코드 A-001 사업장 (100 본사 · 200 공장), [1301] 수주등록과 같은 콤보 */
const AREA_CLSS_TP_CD = "A-001";
/** 수금방법(cltCd) — S-034 수금구분, 입금정보(cltBilCd) — S-035 입금방법 ([1304] 와 같다) */
const METHOD_CLSS_TP_CD = "S-034";
const DEPOSIT_CLSS_TP_CD = "S-035";

const toNameMap = (codes: { clssCd: string; clssDesc: string }[] | undefined) =>
  new Map((codes ?? []).map((code) => [code.clssCd, code.clssDesc.trim()]));

/** 조회년월 칸 — 88, 달력은 월까지만 연다 ([1615] 정산마감의 마감년월과 같은 DateBox) */
const MonthBox = ({
  value,
  onChange,
}: {
  value: string;
  onChange: (month: string) => void;
}) => (
  <DateBox
    className="collection-status-filter__month"
    width={88}
    displayFormat="yyyy-MM"
    useMaskBehavior
    calendarOptions={{ maxZoomLevel: "year" }}
    inputAttr={{ "aria-label": "조회년월" }}
    value={value}
    onValueChange={(val) => {
      // 지우면 이번 달로 둔다 — ym 은 필수다
      onChange(val ? dayjs(val as Date).format("YYYY-MM") : initialConditions().ym);
    }}
  />
);

/**
 * [1305] 수금현황 — 월별 채권관리. 화면 모양은 시안 7321:83144 (유진선 2026-10-21),
 * 내용은 노션 [영업관리 신규메뉴 개발 확인건] 3. 수금현황 개발명세서 (유진선 2026-10-26
 * "개발명세서 기준으로 개발"): 조회단(조회년월 · 거래처 · 영업지역) · 카드 6장 ·
 * 왼쪽 거래처별 월간 채권현황 | 오른쪽 수주별 채권현황 / 수금이력.
 *
 * `검색` 을 눌러야 조건이 걸리고, 고른 거래처 · 수주 · 수금이력이 비워진다.
 * 거래처 줄 → 수주 목록 (같은 조회년월 · 영업지역 + 그 거래처), 수주 줄 → 수금이력.
 * 금액은 모두 API 가 계산한 값을 그대로 보인다.
 */
export const CollectionStatus = () => {
  // 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10)
  const [draft, setDraft] = useTabState<StatusConditions>("draft", initialConditions);
  const [applied, setApplied] = useTabState<StatusConditions>("applied", initialConditions);
  // 조회단 `검색` — 거래처 줄을 거른다. `검색` · Enter 에서 반영, 지우면 바로 전체 (검수3 #66)
  const [searchDraft, setSearchDraft] = useTabState("searchDraft", "");
  const [searchText, setSearchText] = useTabState("searchText", "");
  const [selectedCoNo, setSelectedCoNo] = useTabState<string | null>("selectedCoNo", null);
  const [selectedOrderNo, setSelectedOrderNo] = useTabState<string | null>(
    "selectedOrderNo",
    null,
  );

  // ---------- 조회 ----------
  const params = useMemo(
    () => ({ ym: applied.ym, coNo: applied.coNo, areaCd: applied.areaCd }),
    [applied],
  );
  const summaryQuery = useCltStatusSummary(params);
  const customersQuery = useCltStatusCoMonthList(params);
  const ordersQuery = useCltStatusOrderList(
    selectedCoNo ? { ym: applied.ym, areaCd: applied.areaCd, coNo: selectedCoNo } : null,
  );
  const historyQuery = useCltStatusHistory(selectedOrderNo, applied.ym);

  // ---------- 콤보 ----------
  const coCallQuery = useCoCallListQuery();
  const customerFilter = useMemo(
    () => [
      { label: "전체", value: "" },
      ...(coCallQuery.data ?? [])
        .filter((c) => c.coNo)
        .map((c) => ({ label: c.coNm || String(c.coNo), value: String(c.coNo) })),
    ],
    [coCallQuery.data],
  );
  const areaQuery = useSysCodeByClass(AREA_CLSS_TP_CD);
  const areaFilter = useMemo(
    () => [
      { label: "전체", value: "" },
      ...(areaQuery.data ?? []).map((code) => ({
        label: code.clssDesc.trim(),
        value: code.clssCd,
      })),
    ],
    [areaQuery.data],
  );
  const methodQuery = useSysCodeByClass(METHOD_CLSS_TP_CD);
  const depositQuery = useSysCodeByClass(DEPOSIT_CLSS_TP_CD);

  // ---------- 표 ----------
  const summary = useMemo(() => toSummaryView(summaryQuery.data), [summaryQuery.data]);
  // 합계 줄도 보이는 거래처만 더한다
  const customerItems = useMemo(
    () =>
      filterRowsBySearch(customersQuery.data ?? [], searchText, ["coNo", "coNm"]),
    [customersQuery.data, searchText],
  );
  const customerRows = useMemo(() => toCustomerRows(customerItems), [customerItems]);
  const customerTotals = useMemo(
    () => toCustomerTotals(customerItems),
    [customerItems],
  );
  const orderRows = useMemo(
    () => (selectedCoNo ? toOrderRows(ordersQuery.data ?? []) : []),
    [selectedCoNo, ordersQuery.data],
  );
  const selectedOrder = orderRows.find((o) => o.slRlseNo === selectedOrderNo) ?? null;
  const historyRows = useMemo(
    () =>
      selectedOrderNo
        ? toHistoryRows(
            historyQuery.data ?? [],
            toNameMap(methodQuery.data),
            toNameMap(depositQuery.data),
          )
        : [],
    [selectedOrderNo, historyQuery.data, methodQuery.data, depositQuery.data],
  );

  // 못 받으면 알린다 (422 는 서버가 준 검증 문구로)
  const loadError =
    summaryQuery.error ?? customersQuery.error ?? ordersQuery.error ?? historyQuery.error;
  useEffect(() => {
    if (loadError) {
      toast.error(extractApiErrorMessage(loadError, "수금현황을 불러오지 못했습니다."));
    }
  }, [loadError]);

  const search = () => {
    setApplied(draft);
    setSearchText(searchDraft);
    setSelectedCoNo(null);
    setSelectedOrderNo(null);
  };

  const selectCustomer = (coNo: string) => {
    setSelectedCoNo(coNo);
    setSelectedOrderNo(null);
  };
  // 들어오면 첫 거래처를 골라 수주별 채권현황을 바로 보여 준다 (검수3 #69)
  useAutoSelectFirstRow(customerRows, Boolean(selectedCoNo), (row) =>
    selectCustomer(row.coNo),
  );

  // 리본 — 시안 7281:110276: 인쇄만. 메뉴는 빼고 이 화면 내용만 찍는다 ([1302] 와 같다)
  const contentRef = useRef<HTMLElement>(null);
  useRegisterRibbon([
    { key: "print", onClick: () => printElement(contentRef.current) },
  ]);

  return (
    <div className="layout">
      {/* 조회단 — 시안 7321:83296: 왼쪽 열 `조회년월` [88] / `거래처` [200],
          16 띄워 오른쪽 열 `영업지역` [123], 그 옆 `검색`. 조회년월이 한 달이라
          FilterGroup 의 날짜 · 검색 줄은 끄고 칸을 children 으로 직접 넣는다 */}
      <FilterGroup
        className="collection-status-filter"
        startDate={false}
        endDate={false}
        search={false}
        onSearchClick={search}
      >
        <div className="collection-status-filter__col">
          <div className="collection-status-filter__field">
            <span className="filter__label">조회년월</span>
            <MonthBox value={draft.ym} onChange={(ym) => setDraft({ ...draft, ym })} />
          </div>
          <div className="collection-status-filter__field">
            <span className="filter__label">거래처</span>
            <Select
              className="collection-status-filter__customer"
              data={customerFilter}
              value={draft.coNo}
              onChange={(coNo) => setDraft({ ...draft, coNo })}
            />
          </div>
        </div>
        <div className="collection-status-filter__col">
          <div className="collection-status-filter__field collection-status-filter__field--area">
            <span className="filter__label">영업지역</span>
            <Select
              className="collection-status-filter__area"
              data={areaFilter}
              value={draft.areaCd}
              onChange={(areaCd) => setDraft({ ...draft, areaCd })}
            />
          </div>
          {/* 검색 — 영업지역 아래 빈 줄에 둔다. 조회단 공통 검색 줄을 켜면 세 줄이 되어
              리본이 높아진다 (검수3 #66, 시안에는 없는 칸) */}
          <div className="collection-status-filter__field collection-status-filter__field--area">
            <span className="filter__label">검색</span>
            <TextBox
              className="filter__search collection-status-filter__search"
              value={searchDraft}
              showClearButton
              valueChangeEvent="input"
              onValueChange={(val) => {
                const text = String(val ?? "");
                setSearchDraft(text);
                if (text === "") setSearchText("");
              }}
              onEnterKey={search}
            />
          </div>
        </div>
      </FilterGroup>
      <main ref={contentRef} className="container collection-status">
        <SummaryCards summary={summary} />
        {/* 시안 7321:83340: 왼쪽 | 8 | 오른쪽 (위 · 아래 표 반씩, 사이 8). 시안의 왼쪽 581 은
            거래처 · 금액 다섯 칸만 있던 폭이라, 명세서의 순번 · 거래처코드가 들어가게 40% 로 연다 */}
        <ResizableLayout
          className="collection-status__body"
          first={
            <CustomerSummaryPanel
              rows={customerRows}
              totals={customerTotals}
              loading={customersQuery.isFetching}
              selectedCoNo={selectedCoNo}
              onSelect={selectCustomer}
            />
          }
          second={
            <ResizableLayout
              axis="y"
              first={
                <OrderStatusPanel
                  rows={orderRows}
                  loading={Boolean(selectedCoNo) && ordersQuery.isFetching}
                  selectedOrderNo={selectedOrderNo}
                  onSelect={setSelectedOrderNo}
                />
              }
              second={
                <HistoryPanel
                  order={selectedOrder}
                  rows={historyRows}
                  loading={Boolean(selectedOrderNo) && historyQuery.isFetching}
                />
              }
              initialRatio={0.5}
              minFirstSize={160}
              minSecondSize={160}
            />
          }
          initialRatio={0.4}
          minFirstSize={400}
          minSecondSize={600}
        />
      </main>
    </div>
  );
};
