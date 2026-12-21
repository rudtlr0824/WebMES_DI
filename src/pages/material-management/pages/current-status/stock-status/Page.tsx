import { useMemo, useState } from "react";
import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { Select, toCodeOptions } from "@/shared";
import { withLeadingOption } from "@/shared/utils";
import { useSysCodeByClass } from "@/entities/sys-code";
import { StockStatusTable } from "./ui/Table";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

/**
 * 정우현 2026-08-13: 수불유형 코드 목록은 `L-007`, 입고 화면은 `R` 로
 * 시작하는 유형만 보여 준다.
 */
const INAUD_TYPE_CLSS_TP_CD = "L-007";
const INBOUND_CODE_PREFIX = "R";

export const StockStatus = () => {
  const filterValues = useFilter((s) => s.values);
  const fmDt = String(filterValues.start ?? "");
  const toDt = String(filterValues.end ?? "");

  // 문서 2026.08.21: 조회단의 `구분` 은 `수불유형` 으로 바뀐다.
  // 고르는 것만으로는 조회하지 않는다 — `조회` 를 눌러야 표에 적용된다
  // (생산불출과 같은 규칙).
  const [inaudCd, setInaudCd] = useTabState("inaudCd", "");
  const [appliedInaudCd, setAppliedInaudCd] = useTabState("appliedInaudCd", "");
  const [searchText, setSearchText] = useState("");

  const typeCodeQuery = useSysCodeByClass(INAUD_TYPE_CLSS_TP_CD);
  // 맨 앞에 `전체` — 유형을 한 번 고르면 전체로 돌아갈 길이 없었다 (검수3 #93 · #94)
  const typeOptions = useMemo(
    () =>
      withLeadingOption(
        toCodeOptions(
          (typeCodeQuery.data ?? []).filter((row) =>
            String(row.clssCd ?? "").startsWith(INBOUND_CODE_PREFIX),
          ),
          { code: "clssCd", name: "clssDesc" },
        ),
        { label: "전체", value: "" },
      ),
    [typeCodeQuery.data],
  );

  // VER.3: 인쇄를 공통 리본으로 이전
  useRegisterRibbon([{ key: "print", onClick: () => window.print() }]);

  const FilterFields = (
    <div className="bom-registration__filter">
      <div className="bom-select__wrapper">
        <span className="bom-select__label">수불유형</span>
        <Select
          className="bom-filter__select stock-status__type"
          data={typeOptions}
          value={inaudCd}
          onChange={(next) => setInaudCd(String(next ?? ""))}
          loading={typeCodeQuery.isLoading}
          placeholder="전체"
        />
      </div>
    </div>
  );

  return (
    <div className="layout">
      {/* VER.3 템플릿 라벨은 띄어쓰기 없이 */}
      <FilterGroup
        className="stock-status-filter"
        mainLabel="입고기간"
        onSearchChange={(value) => setSearchText(value)}
        onSearchClick={() => setAppliedInaudCd(inaudCd)}
        children={FilterFields}
      />
      <main className="container stock-status">
        <StockStatusTable
          fmDt={fmDt}
          toDt={toDt}
          inaudCd={appliedInaudCd}
          searchText={searchText}
        />
      </main>
    </div>
  );
};
