import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { Select } from "@/shared";
import { extractApiErrorMessage } from "@/shared/lib";
import { useSysCodeByClass } from "@/entities/sys-code";
import { queryKeys as qltEtcInspKeys, useQltEtcInspList } from "@/entities/qlt-etc-insp";
import { OtherWorkInpectionTable } from "./ui/Table";
import { matchesSearch, toInspectionResultRows } from "./model/map";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

/**
 * 조회단 `구분` — 공통코드 L-1000 (맨 위 `전체`, 하드코딩 금지). 검수3 #41 · #42 하산 2026-11-06
 * "L-1000 은 구분 필터에 연결". [1703] 수입검사 현황과 같은 코드 · 같은 방식 — 고른 값은
 * `검색` 을 눌러야 목록 API 의 `insp_flg` 로 간다
 */
const DIVISION_CLSS = "L-1000";

/**
 * [1705] 계획생산 작업검사 현황 (예전 기타작업검사 현황, 경식님 2026-10-27 이름 변경 · API 배포).
 * [1702] 과 같은 `GET /qlt/etc-insp/list` 를 조회만 한다. 기간은 `검색` 을 눌러야 조회 조건이
 * 되고, `검색` 칸 글자는 받은 목록을 바로 거른다.
 */
export const OtherWorkInspectionStatus = () => {
  // 조회단 `검색` — 목록을 화면에서 거른다 (지우면 원래 목록)
  const [searchText, setSearchText] = useState("");
  const filterValues = useFilter((s) => s.values);
  const queryClient = useQueryClient();
  // 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10)
  const [division, setDivision] = useTabState("division", "");
  const [appliedDivision, setAppliedDivision] = useTabState("appliedDivision", "");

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

  const listQuery = useQltEtcInspList({
    fmDt: String(filterValues.start ?? ""),
    toDt: String(filterValues.end ?? ""),
    insp_flg: appliedDivision,
  });
  const allRows = useMemo(
    () => toInspectionResultRows(listQuery.data ?? []),
    [listQuery.data],
  );
  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    return term ? allRows.filter((row) => matchesSearch(row, term)) : allRows;
  }, [allRows, searchText]);

  useEffect(() => {
    if (listQuery.isError) {
      toast.error(
        extractApiErrorMessage(listQuery.error, "계획생산 작업검사 목록을 불러오지 못했습니다."),
      );
    }
  }, [listQuery.isError, listQuery.error]);

  // 현황 화면 — 리본은 인쇄 하나 (구버전 시안 3411:32296 의 `인쇄`).
  // 예전 목록 위 파란 `출하검사` 버튼은 시안에 없고 아무 동작도 없었다 ([1703] · [1704] 와 같다)
  useRegisterRibbon([{ key: "print", onClick: () => window.print() }]);

  return (
    <div className="layout">
      {/* 시안 `작업지시 일자` — 띄어쓰기 없이 (예전 기본값 `작성일자`) */}
      <FilterGroup
        mainLabel="작업지시일자"
        onSearchChange={setSearchText}
        onSearchClick={() => {
          // 구분이 바뀌면 새 조건으로 받고, 같으면 다시 받는다
          if (division === appliedDivision) {
            void queryClient.invalidateQueries({ queryKey: qltEtcInspKeys.all });
          } else {
            setAppliedDivision(division);
          }
        }}
      >
        {/* 조회단 `구분` — 기간 끝에서 16, 라벨 45 · 칸 270 ([1702] 와 같은 값) */}
        <div className="bom-registration__filter other-work-inspection-status__filter-field">
          <div className="bom-select__wrapper">
            <span className="bom-select__label">구분</span>
            <Select
              className="bom-filter__select other-work-inspection-status__filter-select"
              data={divisionOptions}
              value={division}
              onChange={setDivision}
              loading={divisionQuery.isLoading}
            />
          </div>
        </div>
      </FilterGroup>
      {/* 클래스는 이 화면 것 — 예전 `.other-work-inspection` 은 [1702] 기타작업검사와
          이름이 같아 두 화면의 scss 가 서로 섞였다 */}
      <main className="container other-work-inspection-status">
        <OtherWorkInpectionTable rows={rows} isFetching={listQuery.isFetching} />
      </main>
    </div>
  );
};
