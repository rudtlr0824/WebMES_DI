import dxDataGrid from "devextreme/ui/data_grid";
import dxTreeList from "devextreme/ui/tree_list";
import dxSelectBox from "devextreme/ui/select_box";
import dxList from "devextreme/ui/list";
import dxTreeView from "devextreme/ui/tree_view";
import { locale } from "devextreme/localization";

/**
 * 달력의 월 · 요일 이름 — DevExtreme 은 브라우저 Intl 로 이름을 만드는데 로케일을
 * 정하지 않으면 영어(Jan · Feb, Sun · Mon)로 나왔다 (검수3 #76 매입정산마감 "달력 영어로").
 * DevExtreme 에는 한국어 문구 사전(ko.json)이 없어 문구는 영어 그대로이고, 필요한 문구는
 * 아래 기본 옵션에서 한국어로 덮어쓴다
 */
locale("ko");

/**
 * 그리드가 데이터를 다 불러온 뒤 비어 있으면 빈 목록 안내를 다시 그린다.
 *
 * DevExtreme(25.2)은 dataSource 가 바뀌면 새 행을 그리면서 안내도 그리는데, 이때는
 * 아직 "불러오는 중"(isLoading)이라 안내를 숨겨 두고, 불러오기가 끝난 뒤에는 다시
 * 그리지 않는다. 그래서 조회단 `검색` 으로 목록이 0건이 되면 빈 목록 디자인
 * (아이콘 + "데이터가 없습니다.")이 나오지 않고 표가 그냥 비어 있었다 ([1703]
 * 수입검사 현황에서 확인). 처음 열 때 비어 있는 표는 나중에 크기를 다시 재며 그려져 괜찮았다.
 * updateDimensions 가 크기를 다시 재며 안내를 그린다.
 *
 * 불러오기 상태는 공개 API 에 없어 내부 data 컨트롤러의 loadingChanged 를 듣는다 —
 * 화면이 쓰는 beginCustomLoading / endCustomLoading 도 여기로 온다. 없으면 아무것도 하지 않는다
 */
type LoadingAwareGrid = {
  updateDimensions(): void;
  getController?: (name: "data") =>
    | {
        isEmpty(): boolean;
        isLocalStore(): boolean;
        isCustomLoading(): boolean;
        loadingChanged: { add(handler: (isLoading: boolean) => void): void };
      }
    | undefined;
  getView?: (name: "rowsView") =>
    | { setLoading?: (isLoading: boolean, messageText?: string) => void }
    | undefined;
};

const redrawNoDataAfterLoad = ({
  component,
}: {
  component?: LoadingAwareGrid;
}) => {
  const data = component?.getController?.("data");
  data?.loadingChanged.add((isLoading) => {
    if (!isLoading && data.isEmpty()) component?.updateDimensions();
  });
};

/**
 * 로컬 데이터 그리드에서 DevExtreme 가 스스로 띄우는 "Loading..." 을 끈다.
 *
 * 화면은 처음 받을 때만 beginCustomLoading("로딩 중...") 으로 로딩 패널을 띄운다. 그런데
 * DevExtreme 는 그때 만든 패널을 남겨 두고, 뒤에 dataSource 가 바뀔 때마다(마스터 행을 고를
 * 때마다) 자기 문구 "Loading..." 으로 다시 띄웠다가 200ms 뒤에 닫았다. 하산 2026-11-10
 * [현재고현황] 영상: 행을 누를 때마다 디테일 두 곳에 영어 Loading 이 깜빡이고, 그때마다 모든
 * 패널 머리글 아래 선이 1px 오르내려 화면 전체가 흔들려 보였다 (Windows 배율 화면).
 * 로컬 배열은 바로 그려지므로, 화면이 직접 켠 로딩(custom)만 보이게 한다. 서버에서 받는
 * 그리드(remote store)는 그대로 둔다
 */
const showOnlyCustomLoading = ({ component }: { component?: LoadingAwareGrid }) => {
  const rowsView = component?.getView?.("rowsView");
  const data = component?.getController?.("data");
  const setLoading = rowsView?.setLoading?.bind(rowsView);
  if (!rowsView || !data || !setLoading) return;
  rowsView.setLoading = (isLoading, messageText) => {
    const automatic = isLoading && !data.isCustomLoading() && data.isLocalStore();
    setLoading(automatic ? false : isLoading, messageText);
  };
};

/**
 * 편집 칸을 눌러도 그 행을 고른다.
 *
 * 한 번 눌러 편집을 여는 그리드(startEditAction="click" 인 셀 · 배치 편집)는 칸을 누르는
 * 순간 편집이 열리면서 DevExtreme 이 행 선택(rowClick)을 건너뛴다. 그래서 편집 칸을
 * 누르면 커서는 들어가는데 행이 선택색으로 바뀌지 않았다 (2026-11-09 — 매입단가관리
 * 단가 이력 · 수주등록 등 17개 표). 순번처럼 편집하지 않는 칸은 원래대로 골라졌다.
 * cellClick 은 편집이 열려도 오므로 여기서 그 행을 고른다.
 *
 * 두 번 눌러 편집하는 그리드(첫 클릭이 이미 행을 고른다), 체크박스로만 고르는
 * 그리드(showCheckBoxesMode "always"), 편집하지 않는 칸, 이미 고른 행은 건드리지 않는다
 */
type EditClickGrid = {
  option(name: string): unknown;
  isRowSelected(key: unknown): boolean;
  selectRows(keys: unknown[], preserve: boolean): unknown;
};

type EditClickEvent = {
  component: EditClickGrid;
  rowType?: string;
  key?: unknown;
  column?: { allowEditing?: boolean };
  event?: { ctrlKey?: boolean; metaKey?: boolean };
};

const selectRowOnEditClick = (e: EditClickEvent) => {
  if (e.rowType !== "data" || e.key == null || !e.column?.allowEditing) return;
  const grid = e.component;
  const editing = (grid.option("editing") ?? {}) as {
    allowUpdating?: unknown;
    mode?: string;
    startEditAction?: string;
  };
  if (
    !editing.allowUpdating ||
    (editing.mode !== "cell" && editing.mode !== "batch") ||
    (editing.startEditAction ?? "click") !== "click"
  ) {
    return;
  }
  const selection = (grid.option("selection") ?? {}) as {
    mode?: string;
    showCheckBoxesMode?: string;
  };
  const selectsOnRowClick =
    selection.mode === "single" ||
    (selection.mode === "multiple" && selection.showCheckBoxesMode !== "always");
  if (!selectsOnRowClick || grid.isRowSelected(e.key)) return;
  // 여러 행 선택 그리드는 행을 누를 때와 같게 — Ctrl/Cmd 면 더하고, 아니면 그 행만
  const keep =
    selection.mode === "multiple" && Boolean(e.event?.ctrlKey || e.event?.metaKey);
  void grid.selectRows([e.key], keep);
};

/** 그리드 · 트리리스트 공통 초기화 — 화면에서 onInitialized 를 쓰지 않는다 (위 세 기능) */
const initGrid = (e: {
  component?: LoadingAwareGrid & {
    on(event: "cellClick", handler: (e: EditClickEvent) => void): unknown;
  };
}) => {
  redrawNoDataAfterLoad(e);
  showOnlyCustomLoading(e);
  e.component?.on("cellClick", selectRowOnEditClick);
};

/** 헤더 필터 팝업 — 기본 문구가 영어(OK / Cancel / (Blanks))라 맞춘다 */
const HEADER_FILTER = {
  visible: true,
  texts: { ok: "확인", cancel: "취소", emptyValue: "(빈 값)" },
  // 검수3 #66 "필터링에 검색기능" — 값 목록 위에 검색 칸. 글자가 들어간 값만 남긴다
  search: { enabled: true, mode: "contains", editorOptions: { placeholder: "검색" } },
};

/**
 * 순번 · 비고 열은 필터에서 뺀다. 비고는 자유 입력이라 값마다 다 달라 거를 것이 없다
 * (검수4 #67 하산 2026-11-04 "모두 메뉴 비고 컬럼 필터 필요없음") — `입고비고*` ·
 * `검사비고` 처럼 비고로 끝나는 열도 같다
 */
const REMARK_CAPTION = /비고\*?$/;

const disableRowNumberFilter = (
  columns: { caption?: string; allowHeaderFiltering?: boolean }[],
) => {
  columns.forEach((column) => {
    const caption = column.caption?.trim() ?? "";
    if (caption === "순번" || REMARK_CAPTION.test(caption)) {
      column.allowHeaderFiltering = false;
    }
  });
};

/**
 * DevExtreme 전역 기본 옵션.
 *
 * 1) 컬럼 이동(드래그로 순서 변경) — [공통] 디자인 토큰 2026-07-15
 *    "컬럼 움직일 수 있는 기능" (ColumnReordering 데모 기준).
 * 2) 컬럼 필터(헤더 필터) — 다시 켰다, 순번 · 비고 열만 뺀다.
 *    [1004] Review 2026-07-23 에 전역으로 켰다가, 시안에 아이콘이 없어
 *    2026-09-10 에 전 화면에서 내렸다. 2차 테스트 요구사항 2026-10-05
 *    1번(전체 메뉴: 순번을 제외한 모든 필터를 다시 넣기)으로 다시 켠다.
 *    순번은 행 번호라 거를 값이 없어 customizeColumns 에서 끈다
 *    (54곳에 따로 적지 않도록 여기 한 곳에서).
 * 3) 그룹 패널 안내 문구 — [1505] 유진선 2026-08-26
 *    "그룹화 컬럼 영역 공통 적용 사항 … 안내 문구 추가",
 *    시안 6425:91480 의 `Header/Drag/Text` 문구다. 화면마다 적어 두면
 *    문구가 바뀔 때 14곳을 고쳐야 해서 여기 한 곳에 둔다.
 * 4) 빈 목록 안내 문구 — DevExtreme 기본값은 영어 "No data" 다.
 *    한국어 로케일을 싣지 않고 있어 화면마다 noDataText 를 따로 적어야 했고,
 *    실제로는 101개 그리드 중 11개에만 적혀 있었다 (QA 스윕 2026-08-05).
 *    화면별로 다른 문구가 필요하면 해당 그리드에서 noDataText 로 덮어쓴다.
 *    2026-09-07: 콤보박스는 빠져 있었다. [1603] 생산불출의 `작업지시` 는 기간
 *    안에 작업지시가 없으면 열었을 때 영어 "No data to display" 가 그대로
 *    보였다. 공용 `Select` 는 옵션이 비면 코드형 드롭다운이 아니라 SelectBox
 *    로 떨어지므로(hasCodeOptions 가 빈 배열에 false), CodeSelectBox 에 적어
 *    둔 문구도 닿지 않는다. dxSelectBox 도 같이 맞춘다.
 *
 * 5) 행 색 구분 — 공통화면 수정사항 09.22 "리스트는 왜 라인인지. 디자인은
 *    색상으로 구분되어 있음". 짝수 행에 dx-row-alt 가 붙어야 색을 나눌 수
 *    있다 (색은 overrides.scss).
 *
 * 6) 페이징 끄기 — 10-07 재테스트 Q5 (하산): "MES 에서는 페이징(1, 2 페이지)을
 *    쓰지 않는다. 스크롤로 한 목록에 다 보이게". DevExtreme 기본값은 20행씩
 *    나눠 아래에 1 · 2 페이저를 그린다 — 123개 그리드 중 81개가 끄지 않고
 *    있었다. 여기서 한꺼번에 끈다 (개별 화면의 <Paging enabled={false}/> 는
 *    그대로 둬도 같다).
 *
 * 7) 네이티브 스크롤 — 검수4 #45 "스크롤 수정 / 디자인과 동일하게" (2026-10-28).
 *    VER.4 시안의 스크롤바(굵기 20, 양 끝 화살표 단추)는 index.scss 의 ::-webkit-scrollbar 로
 *    그린다. DevExtreme 의 그려 주는 스크롤바(가는 막대)는 이 규칙을 타지 않아, 140개 그리드 중
 *    52개만 useNative 였고 나머지는 모양이 달랐다. 여기서 모두 네이티브로 맞춘다.
 *
 * 8) 검색 뒤 빈 목록 안내 — 위 redrawNoDataAfterLoad (onInitialized 는 화면에서 쓰지 않는다).
 *
 * 9) 편집 칸을 눌러도 행 선택 — 위 selectRowOnEditClick.
 *
 * 10) 로컬 데이터의 자동 "Loading..." 끄기 — 위 showOnlyCustomLoading.
 *
 * defaultOptions 로 한 곳에서 켜서 앱의 모든 그리드/트리리스트에 적용한다.
 * 개별 화면에서 끄려면 해당 컴포넌트에 allowColumnReordering={false} 또는
 * headerFilter={{ visible: false }} 를 주면 된다.
 */
dxDataGrid.defaultOptions({
  options: {
    paging: { enabled: false },
    pager: { visible: false },
    allowColumnReordering: true,
    headerFilter: HEADER_FILTER,
    customizeColumns: disableRowNumberFilter,
    groupPanel: { emptyPanelText: "그룹화할 컬럼을 여기로 드래그하세요." },
    noDataText: "데이터가 없습니다.",
    // 남는 자동 로딩 패널(loadPanel.enabled: true 인 그리드의 첫 로딩)도 영어가 아니게
    loadPanel: { text: "로딩 중..." },
    rowAlternationEnabled: true,
    scrolling: { useNative: true },
    onInitialized: initGrid,
  },
});

dxTreeList.defaultOptions({
  options: {
    paging: { enabled: false },
    pager: { visible: false },
    allowColumnReordering: true,
    headerFilter: HEADER_FILTER,
    customizeColumns: disableRowNumberFilter,
    groupPanel: { emptyPanelText: "그룹화할 컬럼을 여기로 드래그하세요." },
    noDataText: "데이터가 없습니다.",
    // 남는 자동 로딩 패널(loadPanel.enabled: true 인 그리드의 첫 로딩)도 영어가 아니게
    loadPanel: { text: "로딩 중..." },
    rowAlternationEnabled: true,
    scrolling: { useNative: true },
    onInitialized: initGrid,
  },
});

dxSelectBox.defaultOptions({
  options: {
    noDataText: "데이터가 없습니다.",
  },
});

// 헤더 필터 팝업의 목록(날짜 열은 트리) — 기본 "Select All" 을 맞춘다.
// 검색어에 맞는 값이 없을 때도 영어("No data to display")가 나왔다 (하산 2026-11-10 화면)
dxList.defaultOptions({
  options: {
    selectAllText: "전체 선택",
    noDataText: "데이터가 없습니다.",
  },
});

dxTreeView.defaultOptions({
  options: {
    selectAllText: "전체 선택",
    // 날짜 열 헤더 필터의 트리 — 값이 없거나 검색어에 맞는 날이 없을 때 영어가 나왔다
    // (하산 2026-11-10 생산불출 출고일자 "No data to display")
    noDataText: "데이터가 없습니다.",
  },
});
