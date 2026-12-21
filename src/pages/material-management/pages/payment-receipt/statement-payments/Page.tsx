import { useState } from "react";
import { FilterGroup } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { Select } from "@/shared";
import { StatementPaymentsTable } from "./ui/Table";
import "./styles.scss";

const FilterFields = () => {
  return (
    <div className="bom-registration__filter">
      <div className="bom-select__wrapper">
        <span className="bom-select__label">구분</span>
        <Select
          className="bom-filter__select statement-payments__division"
          data={[{ label: "전체", value: "1" }]}
          value="1"
        />
      </div>
    </div>
  );
};

export const StatementPayments = () => {
  // 조회단 `검색` — 목록을 화면에서 거른다 (지우면 원래 목록)
  const [searchText, setSearchText] = useState("");

  // 현황 화면 — 리본은 인쇄 하나 ([1609] 자재수불장과 같게)
  useRegisterRibbon([{ key: "print", onClick: () => window.print() }]);

  return (
    <div className="layout">
      {/* VER.3 템플릿 — 윗줄 `조회일자` 기간 · `구분`, 아랫줄 공통 `검색`.
          예전에는 공통 검색을 끄고 따로 만든 검색칸(입력해도 아무 일 없음)을 한 줄에 두었다 */}
      <FilterGroup
        className="statement-payments-filter"
        mainLabel="조회일자"
        onSearchChange={setSearchText}
        children={<FilterFields />}
      />
      <main className="container statement-payments">
        <StatementPaymentsTable searchText={searchText} />
      </main>
    </div>
  );
};
