import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { extractApiErrorMessage } from "@/shared/lib";
import { filterRowsBySearch } from "@/shared/utils";
import {
  useQltJajuBarChart,
  useQltJajuCardChart,
  useQltJajuList,
} from "@/entities/qlt-jaju/api/queries";
import { toMonthBars, toSelfInspectionRow, toSummary } from "./model/stats";
import { SummaryPanel } from "./ui/SummaryPanel";
import { StatusDonut } from "./ui/StatusDonut";
import { MonthlyBars } from "./ui/MonthlyBars";
import { InspectionTable } from "./ui/InspectionTable";
import "./styles.scss";

/**
 * 자주검사 현황 (신규 메뉴, 검수 시트 27) — 유진선 2026-10-23 시안 7380:116175.
 * 조회 전용 대시보드: 전체 검사 · 검사 상태(`GET /qlt/jaju-card-chart`) ·
 * 월별 검사 현황(`GET /qlt/jaju-bar-chart`) · 자주검사 목록(`GET /qlt/jaju-his`).
 * 입력 · 저장은 [1706] 자주검사 화면에서 한다. 날짜는 `검색` 을 눌러야 조회 조건이 된다
 */
export const SelfInspectionStatus = () => {
  const filterValues = useFilter((s) => s.values);
  // 조회단 `검색` — 자주검사 목록을 거른다. 카드 · 그래프는 기간 전체 그대로 (검수3 #66)
  const [searchText, setSearchText] = useState("");
  const params = {
    fmDt: String(filterValues.start ?? ""),
    toDt: String(filterValues.end ?? ""),
  };

  const cardQuery = useQltJajuCardChart(params);
  const barQuery = useQltJajuBarChart(params);
  const listQuery = useQltJajuList(params);

  const summary = useMemo(() => toSummary(cardQuery.data), [cardQuery.data]);
  const months = useMemo(() => toMonthBars(barQuery.data), [barQuery.data]);
  const rows = useMemo(
    () =>
      filterRowsBySearch(
        (listQuery.data ?? []).map(toSelfInspectionRow),
        searchText,
        ["process", "group", "itemCode", "itemName", "spec", "worker"],
      ),
    [listQuery.data, searchText],
  );

  const error = cardQuery.error ?? barQuery.error ?? listQuery.error;
  useEffect(() => {
    if (error) {
      toast.error(extractApiErrorMessage(error, "자주검사 현황을 불러오지 못했습니다."));
    }
  }, [error]);

  // 조회 전용 — 리본은 인쇄 하나
  useRegisterRibbon([{ key: "print", onClick: () => window.print() }]);

  return (
    <div className="layout">
      {/* 시안 — `날짜` [123 ~ 123] 와 검색 버튼만이었다. 검수3 #66 "모든 메뉴의 조회단에
          검색" 으로 아랫줄에 검색칸을 둔다 */}
      <FilterGroup mainLabel="날짜" onSearchChange={setSearchText} />
      <main className="container self-inspection-status">
        <div className="self-inspection-status__charts">
          <SummaryPanel summary={summary} />
          <StatusDonut summary={summary} />
          <MonthlyBars months={months} />
        </div>
        <InspectionTable rows={rows} isFetching={listQuery.isFetching} />
      </main>
    </div>
  );
};
