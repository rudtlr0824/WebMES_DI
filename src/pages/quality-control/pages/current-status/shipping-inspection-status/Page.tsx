import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { extractApiErrorMessage } from "@/shared/lib";
import { useQltSlOutInspList } from "@/entities/qlt-out-insp";
import { matchesSearch, toShippingInspectionStatusRow } from "./model/map";
import { ShippingInspectionTable } from "./ui/Table";
import "./styles.scss";

/**
 * [1704] 출하검사 현황 — `GET /qlt/sl-out-insp/list` (수주일자 기간). [1701] 출하검사와 같은
 * 목록이다 (경식님 2026-10-23 노션: "수입검사현황과 동일하게 출하검사 현황도 sl-out-insp/list").
 * 예전에는 작업지시 단위 `GET /qlt/out-insp/list` 였다.
 * 조회 전용. 기간은 `검색` 을 눌러야 조회 조건이 되고, `검색` 칸 글자는 받은 목록을 바로 거른다.
 */
export const ShippingInspectionStatus = () => {
  // 조회단 `검색` — 목록을 화면에서 거른다 (지우면 원래 목록)
  const [searchText, setSearchText] = useState("");
  const filterValues = useFilter((s) => s.values);

  const listQuery = useQltSlOutInspList({
    fmDt: String(filterValues.start ?? ""),
    toDt: String(filterValues.end ?? ""),
  });
  const allRows = useMemo(
    () => (listQuery.data ?? []).map(toShippingInspectionStatusRow),
    [listQuery.data],
  );
  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    return term ? allRows.filter((row) => matchesSearch(row, term)) : allRows;
  }, [allRows, searchText]);

  useEffect(() => {
    if (listQuery.isError) {
      toast.error(
        extractApiErrorMessage(listQuery.error, "출하검사 목록을 불러오지 못했습니다."),
      );
    }
  }, [listQuery.isError, listQuery.error]);

  // 현황 화면 — 리본은 인쇄 하나 (구버전 시안 3411:31850 의 `인쇄`).
  // 예전 목록 위 파란 `출하검사` 버튼은 시안에 없고 아무 동작도 없었다 ([1703] 과 같다)
  useRegisterRibbon([{ key: "print", onClick: () => window.print() }]);

  return (
    <div className="layout">
      {/* 시안 `수주 일자` — 띄어쓰기 없이 (예전 기본값 `작성일자`) */}
      <FilterGroup mainLabel="수주일자" onSearchChange={setSearchText} />
      {/* 클래스는 이 화면 것 — 예전에는 [1701] 의 `.shipping-inspection` 과
          [1703] 의 `import-inspection-table` 을 빌려 쓰고 자기 scss 는 불러오지 않았다 */}
      <main className="container shipping-inspection-status">
        <ShippingInspectionTable rows={rows} isFetching={listQuery.isFetching} />
      </main>
    </div>
  );
};
