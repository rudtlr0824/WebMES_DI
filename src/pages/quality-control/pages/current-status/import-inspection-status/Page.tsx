import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { Select } from "@/shared";
import { extractApiErrorMessage } from "@/shared/lib";
import { useSysCodeByClass } from "@/entities/sys-code";
import { queryKeys as qltTmpKeys, useQltTmpList } from "@/entities/qlt-tmp";
import { toImportInspectionRow } from "./model/map";
import { ImportInspectionTable } from "./ui/Table";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

/**
 * 사업장 — `100` (공통코드 L-999). 경식님 2026-10-26: 예전 `001` 데이터가 모두 `100` 으로
 * 바뀌는 중이다 (10-26 에는 `100` 으로 0 건 · `001` 로 5 건이었다)
 */
const AREA_CD = "100";

/**
 * 조회단 `구분` — 경식님 [Front] 수정사항 확인(26-10-28): 공통코드 L-1000 으로 채운다
 * (하드코딩 금지, 맨 위 `전체`). 지금은 Y 합격 · N 불합격 — [1700] 수입검사의 `판정` 과 같다
 */
const DIVISION_CLSS = "L-1000";

/**
 * [1703] 수입검사 현황 — `GET /qlt/tmp/list` (가입고일자 기간, 2026-10-21 연결).
 * 기간 · 구분은 `검색` 을 눌러야 조회 조건이 된다 — 구분 코드는 목록 API 의 `insp_flg` 로 간다.
 */
export const ImportInspectionStatus = () => {
  // 조회단 `검색` — 목록을 화면에서 거른다 (지우면 원래 목록)
  const [searchText, setSearchText] = useState("");
  // 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10)
  const [division, setDivision] = useTabState("division", "");
  const [appliedDivision, setAppliedDivision] = useTabState("appliedDivision", "");
  const filterValues = useFilter((s) => s.values);
  const queryClient = useQueryClient();

  const divisionQuery = useSysCodeByClass(DIVISION_CLSS);
  const divisionOptions = useMemo(
    () => [
      { label: "전체", value: "" },
      ...(divisionQuery.data ?? []).map((code) => ({
        label: code.clssDesc.trim(),
        value: code.clssCd,
      })),
    ],
    [divisionQuery.data],
  );

  const listQuery = useQltTmpList({
    areaCd: AREA_CD,
    fmDt: String(filterValues.start ?? ""),
    toDt: String(filterValues.end ?? ""),
    insp_flg: appliedDivision,
  });
  const rows = useMemo(
    () => (listQuery.data ?? []).map(toImportInspectionRow),
    [listQuery.data],
  );

  useEffect(() => {
    if (listQuery.isError) {
      toast.error(
        extractApiErrorMessage(listQuery.error, "수입검사 목록을 불러오지 못했습니다."),
      );
    }
  }, [listQuery.isError, listQuery.error]);

  // 현황 화면 — 리본은 인쇄 하나 (구버전 시안 3411:31301 의 `인쇄`).
  // 예전 목록 위 파란 `출하검사` 버튼은 시안에 없고 아무 동작도 없었다
  useRegisterRibbon([{ key: "print", onClick: () => window.print() }]);

  return (
    <div className="layout">
      {/* 라벨은 [1700] 자재수입검사와 같은 `가입고일자` (예전 기본값 `작성일자`) */}
      <FilterGroup
        mainLabel="가입고일자"
        onSearchChange={setSearchText}
        onSearchClick={() => {
          // 구분이 바뀌면 새 조건으로 받고, 같으면 다시 받는다
          if (division === appliedDivision) {
            void queryClient.invalidateQueries({ queryKey: qltTmpKeys.all });
          } else {
            setAppliedDivision(division);
          }
        }}
      >
        {/* 조회단 `구분` — 기간 끝에서 16, 라벨 45 · 칸 270 ([1604] · [1612] 와 같은 값) */}
        <div className="bom-registration__filter import-inspection__filter-field">
          <div className="bom-select__wrapper">
            <span className="bom-select__label">구분</span>
            <Select
              className="bom-filter__select import-inspection__filter-select"
              data={divisionOptions}
              value={division}
              onChange={setDivision}
              loading={divisionQuery.isLoading}
            />
          </div>
        </div>
      </FilterGroup>
      <main className="container import-inspection">
        <ImportInspectionTable
          rows={rows}
          isFetching={listQuery.isFetching}
          searchText={searchText}
        />
      </main>
    </div>
  );
};
