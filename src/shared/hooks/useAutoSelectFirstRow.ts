import { useEffect, useEffectEvent, useRef } from "react";
import type { RefObject } from "react";
import type { DataGridRef } from "devextreme-react/cjs/data-grid";
import { paintSelection } from "./useGridRowFocus";

/** 골라 둔 첫 행에 선택 색이 칠해졌는지 확인하는 간격 · 횟수 (약 2초) */
const PAINT_CHECK_MS = 50;
const PAINT_RETRIES = 40;

/**
 * 메뉴에 들어오면 마스터 목록의 첫 행을 골라 둔다 — 디테일이 곧바로 채워진다.
 *
 * Khasan 검수3 #69 (2026-11-04 PPT 18쪽): "모든 메뉴에 처음 들어가면 첫 행에
 * 포커스가 있고, 디테일에 칸이 보여야 한다. 지금은 마스터에서 하나를 골라야
 * 디테일 칸이 보인다" (예: 매입단가관리 · 구매발주등록).
 *
 * 목록이 처음 채워질 때 한 번만 고른다. 이미 고른 행이 있으면(탭 상태로 되살린
 * 선택 등) 건드리지 않는다. 그 뒤 검색 · 재조회로 목록이 바뀌어도 다시 고르지
 * 않는다 — 사용자가 고른 행이나 비운 선택을 뺏지 않는다.
 *
 * `gridRef` 를 주면 고른 행에 선택 색이 칠해졌는지도 본다. 목록이 막 그려지는
 * 참에 selectedRowKeys 가 들어가면 DevExtreme 은 키를 선택된 것으로 들고만 있고
 * 행에는 색을 칠하지 않았다 — 제품단가관리에서 단가 이력은 나오는데 첫 행이
 * 골라진 것처럼 보이지 않았다 (useGridRowFocus 의 paintSelection 과 같은 문제).
 */
export function useAutoSelectFirstRow<TRow>(
  rows: readonly TRow[] | undefined,
  hasSelection: boolean,
  onSelect: ((row: TRow) => void) | undefined,
  gridRef?: RefObject<DataGridRef | null>,
) {
  const doneRef = useRef(false);

  /** 고른 행이 그리드에 선택으로 들어오고 그려질 때까지 기다렸다가 색을 칠한다 */
  const paintWhenReady = useEffectEvent((row: TRow) => {
    let attempt = 0;
    const check = () => {
      attempt += 1;
      const grid = gridRef?.current?.instance();
      const key = grid?.keyOf(row);
      const rowIndex = grid && key != null ? grid.getRowIndexByKey(key) : -1;
      const ready =
        grid != null &&
        rowIndex >= 0 &&
        grid.isRowSelected(key) &&
        grid.getRowElement(rowIndex)?.[0] != null;
      if (ready) {
        paintSelection(grid, key, rowIndex);
        return;
      }
      if (attempt < PAINT_RETRIES) {
        window.setTimeout(check, PAINT_CHECK_MS);
      }
    };
    // 화면을 떠나도 지우지 않는다 — 횟수가 정해져 있고 그리드가 없으면 그냥 끝난다.
    // 정리(cleanup)에서 지우면 개발 모드(StrictMode)의 재실행이 확인을 없애
    // 색이 칠해지지 않았다
    window.setTimeout(check, PAINT_CHECK_MS);
  });

  const selectFirst = useEffectEvent((row: TRow) => {
    onSelect?.(row);
    if (gridRef) paintWhenReady(row);
  });

  useEffect(() => {
    if (doneRef.current) return;
    if (hasSelection) {
      doneRef.current = true;
      return;
    }
    const first = rows?.[0];
    if (first === undefined) return;
    doneRef.current = true;
    selectFirst(first);
  }, [rows, hasSelection]);
}
