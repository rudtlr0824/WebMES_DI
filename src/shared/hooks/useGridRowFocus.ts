import { useCallback, useRef } from "react";
import type { RefObject } from "react";
import type { DataGridRef } from "devextreme-react/cjs/data-grid";
import { focusWhenFree } from "../lib/focus-when-free";

/** 저장 직후 목록 재조회가 끝날 때까지 기다리는 최대 시간 */
const FOCUS_WINDOW_MS = 5000;

/** 이동한 행을 잠깐 강조하는 클래스 — `datagrid-row-flash.scss` */
const FLASH_CLASS = "grid-row-flash";
/** 애니메이션 길이(scss)보다 조금 길게 — 끝난 뒤 클래스를 뗀다 */
const FLASH_MS = 1800;

/**
 * 이동할 행. 키를 알면 키를, 저장 전에는 서버 키를 알 수 없으면(예: BOM 의
 * 차수는 서버가 매긴다) 행을 고르는 조건을 준다 — 조건에 맞는 행이 여럿이면
 * 목록에서 마지막 행(보통 가장 최근에 추가된 행)을 고른다.
 */
export type GridRowFocusTarget<TRow> = unknown | ((row: TRow) => boolean);

type PendingFocus = {
  target: unknown;
  select: boolean;
  /** 이동한 뒤 편집을 열 칸 — 없으면 열지 않는다 */
  edit?: true | string;
  until: number;
  /** 마지막으로 이동을 적용했을 때의 dataSource — 같으면 다시 끌어오지 않는다 */
  appliedSource: unknown;
};

export type GridInstance = ReturnType<DataGridRef["instance"]>;

/**
 * 커서를 둘 칸. dataField 를 주면 그 칸, `true` 면 처음 보이는 편집 가능한
 * 칸이다 — 순번·선택·버튼 칸은 건너뛴다. 10-07 재테스트 Q4 (하산): "추가 를
 * 누르면 입력할 칸에 커서가 바로 있어야" — 그전에는 몇몇 화면이
 * `editCell(rowIndex, 0)` 으로 맨 앞 순번 칸을 열어 커서가 보이지 않았다.
 */
function resolveEditColumn(
  grid: GridInstance,
  edit: true | string,
): string | undefined {
  if (typeof edit === "string") return edit;
  const columns = grid.getVisibleColumns() as {
    dataField?: string;
    caption?: string;
    type?: string;
    allowEditing?: boolean;
  }[];
  return columns.find(
    (c) =>
      c.dataField &&
      !c.type &&
      c.allowEditing !== false &&
      c.caption !== "순번",
  )?.dataField;
}

/** 연 칸에 커서가 들어갔는지 확인하는 간격과 다시 여는 횟수 */
const EDIT_CHECK_MS = 150;
const EDIT_RETRIES = 10;

/** 칸을 닫거나 커서를 다른 칸으로 옮기는 키 */
const LEAVE_KEYS = new Set(["Tab", "Enter", "Escape"]);

/** 커서가 그 그리드(또는 그 칸이 연 드롭다운) 안에 있는가 */
function isInEditor(grid: GridInstance, active: Element | null) {
  return (
    active != null &&
    active !== document.body &&
    (grid.element().contains(active) ||
      active.closest(".dx-overlay-wrapper") != null)
  );
}

/**
 * 연 칸을 잠깐 지켜본다. 커서가 칸에 들어가지 못했거나, 들어갔다가 body 로
 * 떨어지면(리본 메뉴가 닫히며 포커스를 정리할 때 — 도면관리 `행추가` 메뉴)
 * `reopen` 을 부른다. 들어간 뒤 사용자가 다른 칸으로 옮긴 것은 건드리지 않는다.
 *
 * 사용자가 어디든 누르면 그만 본다 — 그 뒤 커서 자리는 사용자가 정한 것이다.
 * 누른 직후 그리드가 다시 그려지는 10~20ms 동안 커서가 body 에 있는데, 그 순간이
 * 확인과 겹치면 "칸에서 떨어졌다" 로 보고 앞의 칸을 다시 열었다. 자재청구 의뢰등록
 * 청구서 목록에서는 다른 행을 눌렀는데 선택까지 앞의 행으로 돌아갔다
 * (2026-12-03 테스트 서버에서 25번 중 5번)
 *
 * 칸 안에서 Tab · Enter · Esc 를 눌러도 그만 본다 — 칸을 닫거나 옮긴 것도 사용자다.
 * 예전에는 Enter · Esc 로 닫은 칸이 곧바로 다시 열렸고, 값을 치고 Tab 으로 넘어간 뒤
 * 커서가 앞의 칸으로 돌아왔다 (코드가 칸을 연 뒤 1.5초 안에 누르면)
 */
function watchEditor(grid: GridInstance, reopen: () => void, attempt: number) {
  let checks = attempt;
  let landed = false;
  let userPressed = false;
  const onPointerDown = () => {
    userPressed = true;
  };
  const onKeyDown = (event: KeyboardEvent) => {
    // 커서가 칸에 들어간 뒤에 누른 것만 센다 — 아직 들어가지 못했으면 계속 지켜본다
    if (LEAVE_KEYS.has(event.key) && isInEditor(grid, document.activeElement)) {
      userPressed = true;
    }
  };
  // 캡처 단계 — 그리드가 이벤트를 멈춰도 받는다. 이 칸을 열게 한 누름은 이미 지나갔다
  document.addEventListener("pointerdown", onPointerDown, true);
  document.addEventListener("keydown", onKeyDown, true);
  const stop = () => {
    document.removeEventListener("pointerdown", onPointerDown, true);
    document.removeEventListener("keydown", onKeyDown, true);
  };
  const check = () => {
    if (userPressed) {
      stop();
      return;
    }
    const active = document.activeElement;
    if (isInEditor(grid, active)) {
      landed = true;
    } else if (landed && active != null && active !== document.body) {
      stop();
      return; // 사용자가 다른 곳으로 옮겼다
    } else {
      stop();
      if (attempt < EDIT_RETRIES) reopen();
      return;
    }
    checks += 1;
    if (checks < EDIT_RETRIES) window.setTimeout(check, EDIT_CHECK_MS);
    else stop();
  };
  window.setTimeout(check, EDIT_CHECK_MS);
}

/**
 * 칸을 열고 커서가 정말 들어갔는지 본다. 화면이 곧바로 다시 그려지면
 * (리본 등록·상태 갱신) 열린 편집기가 사라지고 커서가 body 로 떨어진다 —
 * 자료관리 이력 표에서 그랬다. 그때는 잠깐 뒤 다시 연다. 키로 행을 다시
 * 찾는다 — 그 사이 행 위치가 바뀌었거나, 데이터를 다시 싣는 중이라 행이
 * 잠깐 없을 수 있다.
 */
function openEditor(
  getGrid: () => GridInstance | undefined,
  key: unknown,
  column: string,
  attempt = 0,
) {
  const grid = getGrid();
  if (!grid) return;
  const rowIndex = grid.getRowIndexByKey(key);
  if (rowIndex < 0) {
    // 그리드가 데이터를 다시 싣는 중이면 행이 잠깐 없다
    if (attempt < EDIT_RETRIES) {
      window.setTimeout(
        () => openEditor(getGrid, key, column, attempt + 1),
        EDIT_CHECK_MS,
      );
    }
    return;
  }
  // 칸이 가로로 화면 밖이면 편집기가 열려도 커서가 들어가지 못한다 — 먼저
  // 그 칸까지 옆으로 민다 (구매발주등록 품목비고, 10-08)
  const cell = grid.getCellElement(rowIndex, column) as unknown as
    | Element
    | ArrayLike<Element>
    | undefined;
  const cellEl = cell && "length" in cell ? cell[0] : cell;
  cellEl?.scrollIntoView({
    block: "nearest",
    inline: "nearest",
    behavior: "instant",
  });
  grid.editCell(rowIndex, column);
  watchEditor(
    grid,
    () => openEditor(getGrid, key, column, attempt + 1),
    attempt,
  );
}

/**
 * 그리드는 선택했다고 하는데 행에 선택 색이 없으면 그 행만 다시 그린다.
 *
 * 저장하자마자 화면이 selectedRowKeys 로 새 키를 넘기면 그 순간에는 목록에
 * 아직 그 행이 없다. 재조회로 행이 들어와도 DevExtreme 은 키를 선택된 것으로
 * 들고만 있고 행에는 색을 칠하지 않았다 — `isRowSelected` 가 true 라 위에서
 * 다시 고르지도 않았다. 10-08 하산: 구매발주등록에서 추가 → 저장한 발주가
 * 마스터 목록에서 선택 표시 없이 나왔다.
 */
export function paintSelection(
  grid: GridInstance,
  key: unknown,
  rowIndex: number,
) {
  if (!grid.isRowSelected(key)) return;
  const rowEl = grid.getRowElement(rowIndex)?.[0] as Element | undefined;
  if (rowEl && !rowEl.classList.contains("dx-selection")) {
    grid.repaintRows([rowIndex]);
  }
}

/**
 * 선택이 풀린 행에 남은 선택 색을 지운다 (paintSelection 의 반대 경우).
 *
 * 편집 칸을 닫으면 DevExtreme 이 그 행을 그때의 선택 상태로 새로 만든다. 칸 템플릿이
 * React 라 새 행은 조금 뒤에야 화면의 행과 바뀌는데, 그 사이 선택이 다른 행으로 가면
 * 선택 색은 화면에 있던 옛 행에서만 지워지고 뒤늦게 들어온 새 행에는 남는다. 그리드는
 * 그 행을 고르지 않은 것으로 알고 있어 다음 선택 때도 지우지 않는다 — 두 번 눌러 편집을
 * 연 뒤 다른 행을 누르면 선택 행이 둘로 보였다 (하산 2026-12-03 품목그룹관리 대분류).
 * 행이 바뀐 뒤(onContentReady)에 부른다
 */
export function clearStaleSelection(grid: GridInstance) {
  grid.getVisibleRows().forEach((row, rowIndex) => {
    if (row.rowType !== "data" || grid.isRowSelected(row.key)) return;
    const rowEls = Array.from(grid.getRowElement(rowIndex) ?? []) as Element[];
    rowEls.forEach((el) => {
      if (!el.classList.contains("dx-selection")) return;
      el.classList.remove("dx-selection");
      el.setAttribute("aria-selected", "false");
    });
  });
}

/** 행이 아직 DOM 에 없을 때 다시 확인하는 간격 */
const RETRY_MS = 50;

function resolveKey(grid: GridInstance, target: unknown): unknown {
  if (typeof target !== "function") return target;
  const match = target as (row: unknown) => boolean;
  const items = (grid.getDataSource()?.items() ?? []) as unknown[];
  for (let i = items.length - 1; i >= 0; i -= 1) {
    if (match(items[i])) return grid.keyOf(items[i]);
  }
  return undefined;
}

/**
 * 행이 보이도록 스크롤 컨테이너를 즉시 옮긴다. 행이 아직 그려지지 않았으면
 * "missing", 옮겼으면 "scrolled", 이미 보이고 있었으면 "visible".
 *
 * `navigateToRow` 는 쓰지 않는다 — 전역 스타일의 `scroll-behavior: smooth`
 * 때문에 스크롤이 애니메이션으로 시작되고, 바로 이어지는 그리드 재렌더가 시작
 * 전 위치(0)를 되돌려 놓아 결국 움직이지 않았다 (공정코드관리 추가, 2026-10-02).
 * 그래서 `behavior: "instant"` 로 직접 옮긴다.
 */
function revealRow(
  grid: GridInstance,
  rowIndex: number,
): "missing" | "scrolled" | "visible" {
  const rowEl = grid.getRowElement(rowIndex)?.[0];
  if (!rowEl) return "missing";
  const container = rowEl.closest<HTMLElement>(".dx-scrollable-container");
  if (!container) {
    // 높이 없는 그리드는 자체 스크롤이 없다 (자료관리 이력 표) — 바깥 스크롤로
    // 보여 주고 넘어간다. 예전엔 "missing" 으로 보고 끝까지 기다리기만 했다
    rowEl.scrollIntoView({ block: "nearest", behavior: "instant" });
    return "visible";
  }
  const rowRect = rowEl.getBoundingClientRect();
  const viewRect = container.getBoundingClientRect();
  let delta = 0;
  if (rowRect.top < viewRect.top) delta = rowRect.top - viewRect.top;
  else if (rowRect.bottom > viewRect.bottom)
    delta = rowRect.bottom - viewRect.bottom;
  if (delta === 0) return "visible";
  container.scrollTo({
    top: container.scrollTop + delta,
    behavior: "instant",
  });
  return "scrolled";
}

/**
 * 이동한 행을 잠깐 강조한다 — 행이 많으면 선택 색만으로는 눈이 바로 찾지
 * 못한다. 틀고정 칸이 있으면 행이 둘로 나뉘어 그려지므로 모두에 붙인다.
 * 스크롤해서 데려온 행만 강조한다 — 이미 보이는 행(사용자가 방금 누른 행)까지
 * 깜빡이면 거슬린다.
 */
function flashRow(grid: GridInstance, rowIndex: number) {
  const rowEls = Array.from(grid.getRowElement(rowIndex) ?? []) as Element[];
  rowEls.forEach((el) => {
    el.classList.remove(FLASH_CLASS);
    // 같은 행을 연달아 강조할 때 애니메이션을 처음부터 다시 돌린다
    void (el as HTMLElement).offsetWidth;
    el.classList.add(FLASH_CLASS);
  });
  window.setTimeout(() => {
    rowEls.forEach((el) => el.classList.remove(FLASH_CLASS));
  }, FLASH_MS);
}

/**
 * 추가/저장한 행을 선택하고 그 행까지 스크롤한 뒤 잠깐 강조한다.
 *
 * 2026-10-02 회의: 행이 많은 목록에서 중간·아래 행을 고치거나 새 행을 추가하면
 * 저장 후 그 행이 어디 있는지 찾을 수 없었다. 저장하면 목록을 다시 불러오면서
 * 선택이 풀리거나(새 행은 임시 키 → 서버 키로 바뀜) 스크롤이 맨 위로 돌아갔다.
 *
 * `focusRow(key)` 를 부르면 그 키가 그리드에 그려지는 순간(onContentReady)
 * 선택 + 그 행까지 스크롤 + 강조를 적용한다. 재조회로 dataSource 가 바뀌면 한 번
 * 더 적용하고, 그 사이 사용자가 다른 행을 눌러도(dataSource 그대로) 되돌리지
 * 않는다.
 *
 * 그리드에 자체 높이(height="100%")가 있어야 스크롤이 된다 — 바깥 div 가
 * 스크롤하면 움직일 스크롤 영역이 없다 (#363).
 */
export function useGridRowFocus<TRow = unknown>(
  gridRef: RefObject<DataGridRef | null>,
) {
  const pendingRef = useRef<PendingFocus | null>(null);

  const retryRef = useRef<number | undefined>(undefined);

  /**
   * onContentReady 시점에는 데이터에 행이 있어도 DOM 에는 아직 없을 때가 있다
   * (추가 직후). 그때는 짧게 기다렸다가 다시 본다 — 대기 시간이 지나면 멈춘다.
   */
  const apply = useCallback(() => {
    window.clearTimeout(retryRef.current);
    const run = () => {
      const pending = pendingRef.current;
      if (!pending) return;
      if (Date.now() > pending.until) {
        pendingRef.current = null;
        return;
      }
      const grid = gridRef.current?.instance();
      if (!grid) return;
      const source: unknown = grid.option("dataSource");
      if (pending.appliedSource === source) return;
      const key = resolveKey(grid, pending.target);
      if (key == null) return;
      const rowIndex = grid.getRowIndexByKey(key);
      if (rowIndex < 0) return;
      if (pending.select && !grid.isRowSelected(key)) {
        void grid.selectRows([key], false);
      }
      const revealed = revealRow(grid, rowIndex);
      if (revealed !== "missing") paintSelection(grid, key, rowIndex);
      if (revealed === "missing") {
        retryRef.current = window.setTimeout(run, RETRY_MS);
        return;
      }
      if (revealed === "scrolled") flashRow(grid, rowIndex);
      pending.appliedSource = source;
      if (pending.edit) {
        const column = resolveEditColumn(grid, pending.edit);
        // 편집은 한 번만 연다 — 재조회 뒤 다시 열면 사용자가 옮긴 커서를 뺏는다
        pending.edit = undefined;
        if (column) {
          // 저장 오류 팝업이 떠 있으면 닫힌 뒤에 연다 — 키로 다시 찾는다
          focusWhenFree(() =>
            openEditor(() => gridRef.current?.instance(), key, column),
          );
        }
      }
    };
    run();
  }, [gridRef]);

  /**
   * `select: false` — 스크롤·강조만 한다. 선택을 화면이 prop 으로 쥐고 있어
   * 그리드가 고른 행이 곧바로 되돌려지는 목록(마스터/디테일)에서 쓴다.
   * `edit` — 이동한 뒤 그 칸(또는 첫 편집 칸)을 열어 커서를 둔다. 추가한 행,
   * 저장할 때 비어 있던 필수 칸에 쓴다.
   */
  const focusRow = useCallback(
    (
      target: GridRowFocusTarget<TRow>,
      options?: { select?: boolean; edit?: true | string },
    ) => {
      if (target == null || target === "") return;
      pendingRef.current = {
        target,
        select: options?.select ?? true,
        edit: options?.edit,
        until: Date.now() + FOCUS_WINDOW_MS,
        appliedSource: undefined,
      };
      apply();
    },
    [apply],
  );

  return { focusRow, onContentReady: apply };
}
