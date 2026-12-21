import { useMemo } from "react";
import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { useJbHistoryQuery } from "./api";
import { mapJbHistoryItemToRow } from "./model/map";
import { PerformanceStatusTable } from "./ui/Table";
import "../planned-production/styles.scss";
import "./styles.scss";

export const PerformanceStatus = () => {
  // VER.3: 인쇄를 공통 리본으로 이전
  useRegisterRibbon([{ key: "print", onClick: () => window.print() }]);

  /*
   * 실적현황 목록 API (백엔드 D1, 2026-10-09) — 예전에는 목업이었다.
   * 기간과 검색어(작업지시번호 · 품번 · 품명 · 주문번호)는 서버가 거른다.
   */
  const filterValues = useFilter((s) => s.values);
  const params = useMemo(
    () => ({
      fmDt: String(filterValues.start ?? ""),
      toDt: String(filterValues.end ?? ""),
      search: String(filterValues.search ?? ""),
    }),
    [filterValues.start, filterValues.end, filterValues.search],
  );
  const listQuery = useJbHistoryQuery(params);
  const rows = useMemo(
    () => (listQuery.data ?? []).map(mapJbHistoryItemToRow),
    [listQuery.data],
  );

  return (
    <div className="layout">
      {/* 조회단 라벨은 시안 [1403] 3820:49975 의 `지시일자` (목록의 첫 칸과 같은 이름) */}
      <FilterGroup
        mainLabel="지시일자"
        searchPlaceholder="작업지시번호, 품번, 품명, 주문번호"
        // 다른 메뉴에 갔다 와도 조회기간 · 검색어가 남는다 (검수3 #29)
        rememberInTab
        // 검색어를 지우면 검색 버튼을 기다리지 않고 전체 목록으로 돌아간다
        onSearchChange={(value) => {
          if (value.trim()) return;
          const prev = useFilter.getState().values;
          if (prev.search) useFilter.getState().setValues({ ...prev, search: "" });
        }}
      />
      <main className="container planned-production performance-status">
        <PerformanceStatusTable rows={rows} loading={listQuery.isFetching} />
      </main>
    </div>
  );
};
