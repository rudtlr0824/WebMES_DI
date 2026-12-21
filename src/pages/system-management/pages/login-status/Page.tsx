import { useState } from "react";
import { FilterGroup } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { LoginStatusTable } from "./ui/Table";

export const LoginStatus = () => {
  // VER.3: 인쇄를 공통 리본으로 (2026-09-10 지적 — 버튼이 아예 없었다)
  useRegisterRibbon([{ key: "print", onClick: () => window.print() }]);
  // 조회단 `검색` — `검색` · Enter 에서 목록을 거르고, 지우면 바로 전체 (검수3 #66.
  // 칸은 있었는데 목록에 이어져 있지 않았다)
  const [searchText, setSearchText] = useState("");

  return (
    <div className="layout">
      {/* VER.3 [1002] 6304:63882 — 조회 항목명 `기간` */}
      <FilterGroup mainLabel="기간" onSearchChange={setSearchText} />
      <main className="page-wrapper container">
        <LoginStatusTable searchText={searchText} />
      </main>
    </div>
  );
};
