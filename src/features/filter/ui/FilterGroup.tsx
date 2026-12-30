import "./filter.scss";
import { useFilter } from "../model/useFilter";
import { RibbonActions, useRibbonCollapse } from "@/features/ribbon";
import { DateBox, TextBox } from "devextreme-react";
import type { DateBoxRef } from "devextreme-react/date-box";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import dayjs from "dayjs";
import { defaultPeriod } from "@/shared/utils/defaultPeriod";
import {
  readTabState,
  toTabKey,
  writeTabState,
} from "@/shared/hooks/useTabState";
import type { FilterValues, FilterGroupProps } from "../model/types";
import searchIcon from "./search-icon.svg";

/** 탭 상태 저장소에서 조회단 값을 두는 키 */
const TAB_FILTER_KEY = "filter-group";

function initialDateRange(preset: FilterGroupProps["presetStart"], presetEnd?: FilterGroupProps["presetEnd"]) {
  const end = presetEnd === "nextWeek"
    ? dayjs().add(7, "day").format("YYYY-MM-DD")
    : dayjs().format("YYYY-MM-DD");
  const start =
    preset === "lastYear"
      ? dayjs().subtract(1, "year").format("YYYY-MM-DD")
      : dayjs().subtract(1, "month").format("YYYY-MM-DD");
  return { start, end };
}

/** 월 단위 날짜 칸의 달력 — 렌더마다 새 객체면 DevExtreme 가 달력을 다시 짠다 */
const MONTH_CALENDAR = { maxZoomLevel: "year" } as const;

export const FilterGroup: React.FC<FilterGroupProps> = ({
  className,
  startDate = true,
  endDate = true,
  search = true,
  searchLabel = "검색",
  searchPlaceholder,
  searchTrailing,
  children,
  mainLabel = "작성일자",
  onSearchClick,
  onSearchChange,
  onDateChange,
  presetStart = "lastMonth",
  presetEnd = "today",
  focusEndOnStartPick = false,
  // 모든 화면이 기간 · 검색어를 탭에 기억한다 — 다른 메뉴에 갔다 오면 화면이 처음으로
  // 돌아갔다 (하산 2026-11-10, 검수3 #29 의 나머지 화면). 예전에는 6 개 화면만 켜 두었다
  rememberInTab = true,
  dateUnit = "day",
}) => {
  const dateDisplayFormat = dateUnit === "month" ? "yyyy-MM" : "yyyy-MM-dd";
  // 일 단위 칸에는 넘기지 않는다 — undefined 를 넘기면 달력 기본 옵션을 지운다
  const monthProps = dateUnit === "month" ? { calendarOptions: MONTH_CALENDAR } : {};
  const setValues = useFilter((s) => s.setValues);
  const range = startDate && endDate;
  const tabKey = toTabKey(useLocation().pathname);
  // 이 탭에서 전에 보던 기간·검색어 — 있으면 기본 기간 대신 되살린다
  const stateKey = range ? TAB_FILTER_KEY + "-two-months" : TAB_FILTER_KEY;
  const [restored] = useState(() =>
    rememberInTab
      ? readTabState<FilterValues>(tabKey, stateKey)?.value
      : undefined,
  );
  const collapsed = useRibbonCollapse((s) => s.collapsed);
  /**
   * 조회 조건 스토어는 전역인데 기본 조회기간은 화면마다 다르다(presetStart/
   * presetEnd). 그래서 앞 화면에서 고른 기간과 검색어가 그대로 남아, 새 화면은
   * 자기 기본값을 입력칸에 보여 주면서 목록은 앞 화면 조건으로 조회했다.
   * (2026-08-21 확인: 구매발주등록에서 2025-01-01 로 조회한 뒤 구매발주현황에
   * 들어가면 칸은 2026-07-21 인데 요청은 fm_dt=2025-01-01 로 나갔다.)
   *
   * 스토어를 맞추는 일을 effect 로 하면 늦다 — 목록 컴포넌트가 첫 렌더에서 이미
   * 스토어를 읽어 옛 기간으로 요청을 한 번 보낸 뒤에야 고쳐졌다. FilterGroup 은
   * 화면에서 목록보다 먼저 그려지므로, 초기값을 만드는 이 자리에서 맞춘다.
   *
   * 되살린 값은 보이던 칸 그대로 조회 조건으로도 쓴다 — `검색` 전에 고친 기간도
   * 돌아오면 그 기간으로 조회된다.
   */
  const [filters, setFilters] = useState<FilterValues>(() => {
    const base = restored ?? {
      ...(range ? defaultPeriod() : initialDateRange(presetStart, presetEnd)),
      search: "",
    };
    const prev = useFilter.getState().values;
    useFilter.getState().setValues({ ...prev, ...base });
    return base;
  });

  // 보이는 조건을 이 탭에 적어 둔다 (rememberInTab — 기본으로 켜져 있다)
  useEffect(() => {
    if (rememberInTab) writeTabState(tabKey, stateKey, filters);
  }, [rememberInTab, tabKey, stateKey, filters]);

  // 되살린 검색어는 화면 목록도 거르도록 한 번 알린다
  useEffect(() => {
    if (restored?.search) onSearchChange?.(restored.search);
    // 처음 그릴 때 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 같은 화면에서 preset 이 바뀌는 경우(드물다)만 다시 맞춘다 — 처음 그릴 때는
  // 위 초기값이 이미 맞췄다 (여기서 다시 맞추면 되살린 기간을 기본값으로 덮는다)
  const presetSignature = `${range}|${presetStart}|${presetEnd}`;
  const appliedPreset = useRef(presetSignature);
  useLayoutEffect(() => {
    if (appliedPreset.current === presetSignature) return;
    appliedPreset.current = presetSignature;
    const { start, end } = range ? defaultPeriod() : initialDateRange(presetStart, presetEnd);
    const prev = useFilter.getState().values;
    if (prev.start === start && prev.end === end) return;
    useFilter.getState().setValues({ ...prev, start, end });
    setFilters((f) => ({ ...f, start, end }));
  }, [presetSignature, presetStart, presetEnd, range]);

  /**
   * 시작 날짜를 고르면 끝 날짜 칸으로 커서를 넘긴다 (focusEndOnStartPick).
   * 달력에서 고른 경우 팝업이 닫히면서 DevExtreme 이 시작 칸으로 포커스를
   * 도로 가져가므로, 팝업이 열려 있었다면 닫힌 뒤에 옮긴다. 직접 입력한
   * 경우는 팝업이 없어 그 자리에서 옮긴다.
   */
  const endDateRef = useRef<DateBoxRef>(null);
  const startPopupOpen = useRef(false);
  const moveToEndAfterClose = useRef(false);

  const focusEndDate = () => endDateRef.current?.instance()?.focus();

  const handleChange = (name: string, value: string) => {
    const next = { ...filters, [name]: value };
    setFilters(next);
    // 날짜는 `조회` 전에도 필요한 화면이 있어 고르는 즉시 알려 준다
    if (name === "start" || name === "end") {
      onDateChange?.({ start: next.start ?? "", end: next.end ?? "" }, name);
    }
  };

  const handleClick = () => {
    const prev = useFilter.getState().values;
    setValues({ ...prev, ...filters });
    // 검색어도 이때 넘긴다 — 화면은 이 값으로 목록을 거른다
    onSearchChange?.(filters.search ?? "");
    onSearchClick?.();
  };

  return (
    <div
      className={["filter", collapsed ? "filter--collapsed" : "", className]
        .filter(Boolean)
        .join(" ")}
    >
      {/* 리본 좌측: 검색 영역 — 조건(날짜/구분 등) 윗줄, 검색 아랫줄, 우측에 세로로 걸친 검색 버튼
          (UI GUIDE 03. Ribbon — Search Area) */}
      <div className="filter__search-area">
        <div className="filter__fields">
          {startDate || endDate ? (
            <>
              <span className="filter__label">{mainLabel}</span>
              <div className="filter__row-fields">
                <div className="filter__date-wrapper">
                  {startDate && (
                    <DateBox
                      width={123}
                      name="start"
                      displayFormat={dateDisplayFormat}
                      {...monthProps}
                      // 날짜 칸에 임의 텍스트 입력 방지 — DATE 형식만 허용
                      // ([공통] 디자인 토큰 2026-07-15 조회일자 항목)
                      useMaskBehavior
                      value={filters.start}
                      onValueChange={(val) => {
                        handleChange("start", dayjs(val).format("YYYY-MM-DD"));
                        if (!focusEndOnStartPick) return;
                        if (startPopupOpen.current) {
                          moveToEndAfterClose.current = true;
                        } else {
                          focusEndDate();
                        }
                      }}
                      onOpened={() => {
                        startPopupOpen.current = true;
                      }}
                      onClosed={() => {
                        startPopupOpen.current = false;
                        if (!moveToEndAfterClose.current) return;
                        moveToEndAfterClose.current = false;
                        // 팝업이 포커스를 돌려놓은 뒤에 옮겨야 남는다
                        setTimeout(focusEndDate, 0);
                      }}
                    />
                  )}
                  {startDate && endDate && (
                    <span className="filter__label filter__label--tilde">~</span>
                  )}
                  {endDate && (
                    <DateBox
                      ref={endDateRef}
                      width={123}
                      name="end"
                      displayFormat={dateDisplayFormat}
                      {...monthProps}
                      useMaskBehavior
                      value={filters.end}
                      onValueChange={(val) =>
                        handleChange("end", dayjs(val).format("YYYY-MM-DD"))
                      }
                    />
                  )}
                </div>
                {children}
              </div>
            </>
          ) : children ? (
            /* 날짜 없이 조건(구분/거래처 등)만 — 검색 라벨과 같은 열에서 시작하도록 전체 폭 차지 */
            <div className="filter__fields-children">{children}</div>
          ) : null}
          {search && (
            <>
              <span className="filter__label">{searchLabel}</span>
              <div className="filter__row-fields">
                <TextBox
                  className="filter__search"
                  name="search"
                  value={filters.search}
                  placeholder={searchPlaceholder}
                  showClearButton
                  // 글자는 `검색`(또는 Enter)을 눌러야 목록을 거른다 — 칠 때마다 거르면
                  // 조건을 다 넣기 전에 목록이 바뀌었다 (2026-11-05 요청: 조회단은 모두
                  // 검색 버튼으로). 칸 값은 타이핑마다 들고 있어 Enter · 버튼이 바로 쓴다.
                  // 지우면(X · 다 지움) 그 자리에서 전체 목록으로 되돌린다
                  valueChangeEvent="input"
                  onValueChange={(val) => {
                    const text = String(val ?? "");
                    handleChange("search", text);
                    if (text === "") {
                      const prev = useFilter.getState().values;
                      setValues({ ...prev, search: "" });
                      onSearchChange?.("");
                    }
                  }}
                  onEnterKey={handleClick}
                />
                {searchTrailing}
              </div>
            </>
          )}
        </div>
        <button
          type="button"
          className="filter__search-btn"
          onClick={handleClick}
        >
          <img
            className="filter__search-btn-icon"
            src={searchIcon}
            alt=""
            aria-hidden
            draggable={false}
          />
          <span className="filter__search-btn-label">검색</span>
        </button>
      </div>

      {/* 리본 우측: 현재 화면이 등록한 액션 버튼 (추가/삭제/저장 등) */}
      <RibbonActions />
    </div>
  );
};
