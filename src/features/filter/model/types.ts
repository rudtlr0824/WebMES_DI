type BaseFilterValues = {
  start: string;
  end: string;
  search: string;
};

export type FilterValues<T extends object = {}> = Partial<BaseFilterValues & T>;

export type FilterStore = {
  values: FilterValues;
  setValues: (payload: FilterValues) => void;
};

export type FilterGroupProps = Partial<{
  /**
   * 리본 바깥 요소에 붙는 클래스 — 조건 배치가 공통 규칙과 다른 화면이
   * 자기 스타일시트에서만 위치를 바꿀 수 있게 한다 (예: [1603] 생산불출).
   */
  className: string;
  startDate: boolean;
  endDate: boolean;
  search: boolean;
  select: boolean;
  children: React.ReactNode;
  searchLabel: string;
  /** 검색 입력창 placeholder (예: [1706] "스캔 또는 입력해주세요") */
  searchPlaceholder: string;
  /**
   * 검색 입력창 오른쪽에 붙는 조건 — 시안이 검색과 같은 줄에 둔 항목용
   * (예: [1617] 현재고현황의 `현 재고 0 포함` 체크박스).
   */
  searchTrailing: React.ReactNode;
  mainLabel: string;
  /** `조회` bosilganda — masalan tashqi `itm_grp_clss_cd` ni “commit” qilish */
  onSearchClick?: () => void;
  /**
   * 검색어를 목록에 적용할 때 호출 — `검색` 버튼 · Enter 를 누를 때, 그리고 칸을
   * 지웠을 때(전체로 되돌림). 칠 때마다 부르지 않는다 (2026-11-05)
   */
  onSearchChange?: (value: string) => void;
  /**
   * 날짜를 고르는 즉시 호출 — `조회` 를 누르기 전이라도 기간이 필요한 화면용.
   * (예: [1603] 생산불출은 기간으로 작업지시 콤보를 다시 채운다)
   */
  /**
   * 날짜를 고를 때마다 불린다. `field` 는 방금 고친 쪽 — 기간을 다 고른 뒤에만
   * 움직이고 싶은 화면이 있어(예: [1502] 소요량 전개) 어느 칸이었는지 알려 준다.
   */
  onDateChange?: (
    range: { start: string; end: string },
    field: "start" | "end",
  ) => void;
  /**
   * 시작 날짜를 고르면 커서를 끝 날짜 칸으로 넘긴다 — 기간을 왼쪽에서
   * 오른쪽으로 한 번에 고르게 하는 화면용 (예: [1502] 소요량 전개).
   * 기본은 꺼짐 — 다른 화면의 손버릇을 건드리지 않는다.
   */
  focusEndOnStartPick?: boolean;
  /**
   * Boshlang‘ich `start` / `end` oralig‘i.
   * `lastYear` — tugash = bugun, boshlash = 1 yil oldin (masalan 수주 일자).
   */
  presetStart?: "lastMonth" | "lastYear";
  /**
   * 기간·검색어를 이 탭에 기억해 두고, 다른 탭에 갔다 오면 되살린다
   * (`useTabState` 와 같은 저장소, 탭을 닫으면 지워진다). 기본값은 켜짐 — 끄려면 false.
   * 되살린 검색어는 `onSearchChange` 로 한 번 알려 준다. 화면이 따로 들고 있는
   * 값(고른 코드, 체크한 행 …)은 화면이 `useTabState` 로 기억해야 한다.
   */
  rememberInTab?: boolean;
  presetEnd?: "today" | "nextWeek";
  /**
   * 날짜 칸의 단위 — `month` 면 `yyyy-MM` 으로 보이고 달력도 월까지만 연다.
   * 값은 그대로 `YYYY-MM-DD` 로 스토어에 들어간다 (월 API 는 앞 7자리를 쓴다).
   * 예: [1617] 현재고현황의 `기준전월이월` (검수3 #95 "조회년월이 일까지")
   */
  dateUnit?: "day" | "month";
}>;
