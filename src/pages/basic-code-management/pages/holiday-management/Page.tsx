import { useEffect, useMemo, useRef, useState } from "react";
import dayjs from "dayjs";
import { ConfirmPopup, ResizableLayout } from "@/shared";
import { FilterGroup } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import type { DataGridRef } from "devextreme-react/data-grid";
import { HolidayList } from "./ui/holiday-list/HolidayList";
import { HolidayCalendar } from "./ui/holiday-calendar/HolidayCalendar";
import { mapDayOffToHoliday, type Holiday } from "./model/types";
import {
  useDayOffDeleteMutation,
  useDayOffInsertMutation,
  useDayOffListQuery,
  useDayOffUpdateMutation,
} from "./api/queries";
import "./styles.scss";
import { extractApiErrorMessage } from "@/shared/lib";
import { useTabState } from "@/shared/hooks/useTabState";

export const HolidayManagement = () => {
  // 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10)
  const [year, setYear] = useTabState("year", () => dayjs().year());
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [selectedDate, setSelectedDate] = useTabState<string | null>("selectedDate", null);
  const [isSaving, setIsSaving] = useState(false);
  const [popup, setPopup] = useState<string | null>(null);
  /**
   * 검색어는 FilterGroup 안의 로컬 상태이고, 전역 필터 스토어에는 [검색] 을
   * 눌러야 반영된다. 스토어를 읽으면 입력칸을 비워도 옛 검색어가 남아 목록이
   * 좁혀진 채로 있다 — 타이핑마다 오는 onSearchChange 로 직접 받는다.
   */
  const [searchTerm, setSearchTerm] = useState("");
  const originalRef = useRef<Map<string, string>>(new Map());
  const gridRef = useRef<DataGridRef<Holiday, string>>(null);
  // 달력에서 고른·추가한 휴무일을 목록에서도 보여 준다 — 목록이 길면 아래에
  // 붙은 새 날짜가 보이지 않았다 (2026-10-02 회의). 선택은 prop 으로 쥐고 있어
  // 스크롤·강조만 한다.
  const { focusRow, onContentReady: handleListContentReady } = useGridRowFocus(
    gridRef as React.RefObject<DataGridRef | null>,
  );
  /**
   * `holidays` 의 동기 사본. 저장 직전에 그리드의 열린 편집을 커밋하면
   * onRowUpdating → setHolidays 가 돌지만 setState 는 비동기라 같은 핸들러
   * 안에서는 아직 옛 배열이 보인다. 그래서 ref 로도 같이 들고 있는다.
   */
  const holidaysRef = useRef<Holiday[]>([]);

  const updateHolidays = (
    next: Holiday[] | ((prev: Holiday[]) => Holiday[]),
  ) => {
    const value = typeof next === "function" ? next(holidaysRef.current) : next;
    holidaysRef.current = value;
    setHolidays(value);
  };

  const listQuery = useDayOffListQuery();
  const insertMutation = useDayOffInsertMutation();
  const updateMutation = useDayOffUpdateMutation();
  const deleteMutation = useDayOffDeleteMutation();

  // 서버 데이터 → 작업 상태 (원본 스냅샷 보관)
  useEffect(() => {
    if (!listQuery.data) return;
    const mapped = listQuery.data.map(mapDayOffToHoliday).filter((h) => h.date);
    const snap = new Map<string, string>();
    mapped.forEach((h) => snap.set(h.date, h.remark));
    originalRef.current = snap;
    updateHolidays(mapped);
    // 다시 받은 목록에 있는 날이면 고른 채로 둔다 — 예전에는 받을 때마다 풀어서, 탭에
    // 기억한 선택이 돌아오자마자 지워졌다
    setSelectedDate((prev) => (prev && snap.has(prev) ? prev : null));
  }, [listQuery.data]);

  const holidaySet = useMemo(
    () => new Set(holidays.map((h) => h.date)),
    [holidays],
  );

  // 선택 연도 행만 (날짜순)
  const yearHolidays = useMemo(() => {
    const prefix = `${year}-`;
    return holidays
      .filter((h) => h.date.startsWith(prefix))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [holidays, year]);

  /**
   * 검색어로 목록을 좁힌다 — 휴무일 / 비고 둘 다 대상.
   * 검색어를 지우면 그대로 전체 목록이 돌아온다.
   */
  const visibleHolidays = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return yearHolidays;
    return yearHolidays.filter(
      (h) =>
        h.date.toLowerCase().includes(q) ||
        (h.remark ?? "").toLowerCase().includes(q),
    );
  }, [yearHolidays, searchTerm]);

  /** `추가` 로 넣은 날은 목록에 그려진 뒤 비고 칸을 연다 (10-07 Q4) */
  const editRemarkRef = useRef(false);

  useEffect(() => {
    if (!selectedDate) return;
    focusRow(selectedDate, {
      select: false,
      edit: editRemarkRef.current ? "remark" : undefined,
    });
    editRemarkRef.current = false;
  }, [selectedDate, visibleHolidays, focusRow]);

  // 달력에서 날짜 클릭 → 휴무일 추가(없으면) + 선택
  const toggleHoliday = (date: string) => {
    setSelectedDate(date);
    updateHolidays((prev) =>
      prev.some((h) => h.date === date)
        ? prev
        : [...prev, { date, remark: "" }],
    );
  };

  const handleAdd = () => {
    if (!selectedDate) {
      setPopup("달력에서 날짜를 선택해주세요.");
      return;
    }
    // 달력을 누를 때 이미 목록에 들어가 있다 — 목록이 그대로면 바로 연다
    if (holidays.some((h) => h.date === selectedDate)) {
      focusRow(selectedDate, { select: false, edit: "remark" });
      return;
    }
    editRemarkRef.current = true;
    toggleHoliday(selectedDate);
  };

  const handleDelete = () => {
    if (!selectedDate) {
      setPopup("삭제할 휴무일을 선택해주세요.");
      return;
    }
    updateHolidays((prev) => prev.filter((h) => h.date !== selectedDate));
    setSelectedDate(null);
  };

  const handleRemarkChange = (date: string, remark: string) => {
    updateHolidays((prev) =>
      prev.map((h) => (h.date === date ? { ...h, remark } : h)),
    );
  };

  const handleSearch = () => {
    void listQuery.refetch();
    setSelectedDate(null);
  };

  const handleSave = async () => {
    if (isSaving) return;
    // 비고를 입력하고 곧바로 리본의 저장을 누르면 셀 편집이 아직 열려 있어
    // onRowUpdating 이 돌지 않는다 — 먼저 커밋해야 입력값이 반영된다.
    await gridRef.current?.instance().saveEditData();

    const original = originalRef.current;
    const rows = holidaysRef.current;
    const current = new Map(rows.map((h) => [h.date, h.remark]));

    const toInsert = rows.filter((h) => !original.has(h.date));
    const toUpdate = rows.filter(
      (h) => original.has(h.date) && original.get(h.date) !== h.remark,
    );
    const toDelete = Array.from(original.keys()).filter((d) => !current.has(d));

    if (
      toInsert.length === 0 &&
      toUpdate.length === 0 &&
      toDelete.length === 0
    ) {
      setPopup("변경된 내용이 없습니다.");
      return;
    }

    setIsSaving(true);
    try {
      for (const h of toInsert) {
        await insertMutation.mutateAsync({
          expt_dt: h.date,
          expt_rmk: h.remark,
        });
      }
      for (const h of toUpdate) {
        await updateMutation.mutateAsync({
          expt_dt: h.date,
          expt_rmk: h.remark,
        });
      }
      for (const d of toDelete) {
        await deleteMutation.mutateAsync({ expt_dt: d });
      }
      await listQuery.refetch();
      setPopup("저장되었습니다.");
    } catch (error) {
      setPopup(extractApiErrorMessage(error, "저장에 실패했습니다."));
    } finally {
      setIsSaving(false);
    }
  };

  // D-3: 서버 스냅샷과 비교해 추가/수정/삭제가 하나라도 있으면 dirty
  const isDirty = useMemo(() => {
    const original = originalRef.current;
    const current = new Map(holidays.map((h) => [h.date, h.remark]));
    if (holidays.some((h) => !original.has(h.date))) return true;
    if (
      holidays.some(
        (h) => original.has(h.date) && original.get(h.date) !== h.remark,
      )
    )
      return true;
    return Array.from(original.keys()).some((d) => !current.has(d));
  }, [holidays]);
  useUnsavedChangesRegistration(isDirty);

  // VER.3: 추가/저장/삭제 버튼을 공통 리본으로 이전 (핸들러는 이 화면에 유지)
  useRegisterRibbon([
    { key: "add", onClick: handleAdd },
    { key: "delete", onClick: handleDelete },
    { key: "print", onClick: () => window.print() },
    {
      key: "save",
      // D-3: 변경된 내용이 있을 때만 저장 활성화
      onClick: () => void handleSave(),
      disabled: isSaving || !isDirty,
    },
  ]);

  return (
    <div className="layout holiday-management-layout">
      <FilterGroup
        startDate={false}
        endDate={false}
        onSearchClick={handleSearch}
        onSearchChange={setSearchTerm}
      />
      <main className="page-wrapper container holiday-management-page">
        {/* VER.3 D-2: 목록/달력 패널을 스플리터로 함께 리사이즈 */}
        <ResizableLayout
          first={
            <HolidayList
              holidays={visibleHolidays}
              selectedDate={selectedDate}
              onSelect={setSelectedDate}
              onRemarkChange={handleRemarkChange}
              originalRemarks={originalRef.current}
              gridRef={gridRef}
              onContentReady={handleListContentReady}
            />
          }
          second={
            <HolidayCalendar
              year={year}
              holidaySet={holidaySet}
              selectedDate={selectedDate}
              onToggleDate={toggleHoliday}
              onYearChange={setYear}
            />
          }
          // 시안 [1108] — 1920 에서 목록 644 · 캘린더 1052 (다른 목록·상세 화면과 같은 비율)
          initialRatio={0.3809}
          minFirstSize={360}
          minSecondSize={420}
        />
      </main>

      {popup && (
        <ConfirmPopup
          isOpen
          text={popup}
          btnCount="single"
          okText="확인"
          onConfirm={() => setPopup(null)}
          onCancel={() => setPopup(null)}
        />
      )}
    </div>
  );
};
