import { useState } from "react";
import { FilterGroup, useFilter } from "@/features/filter";
import { ProcessCodeTable } from "./ui/Table";

export const ProcessCodeManagement = () => {
  // 조회 클릭마다 증가 → Table 에서 미저장 행 초기화 + 재조회 트리거
  const [searchTick, setSearchTick] = useState(0);
  const setValues = useFilter((s) => s.setValues);

  return (
    <div className="layout">
      <FilterGroup
        startDate={false}
        endDate={false}
        search={true}
        onSearchClick={() => setSearchTick((t) => t + 1)}
        onSearchChange={(val) => {
          // 검색어를 비우면(X) 조회 없이 즉시 전체 목록 표시
          if (!val.trim()) {
            const prev = useFilter.getState().values;
            setValues({ ...prev, search: "" });
          }
        }}
      />
      <main className="page-wrapper container">
        <ProcessCodeTable searchTick={searchTick} />
      </main>
    </div>
  );
};
