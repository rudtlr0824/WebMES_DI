/**
 * 인쇄할 때 그리드를 A4 폭에 맞게 축소한다.
 *
 * DevExtreme 은 헤더와 데이터 행을 **두 개의 다른 table** 로 그리고,
 * 두 table 의 `<col>` 너비를 px 로 똑같이 맞춰 둔다 (둘 다 `table-layout: fixed`).
 * 그래서 인쇄 CSS 에서 `width: 100%` / `col { width: auto }` 로 너비를 풀면
 * 두 table 이 각자 내용에 맞춰 폭을 다시 잡아 서로 어긋난다 — 컬럼이 밀리고
 * 빈 칸이 생긴 것처럼 보인다 (2026-09-14 Khasan 리포트).
 *
 * 그래서 너비는 건드리지 않고 그리드 전체를 `zoom` 으로 줄인다.
 * 두 table 이 같은 비율로 줄어드니 정렬은 그대로 유지된다.
 *
 * `beforeprint` 에 걸어 두므로 리스트별 인쇄(`printElement`)와 리본의 화면 전체
 * 인쇄(`window.print`) 양쪽 모두에 적용된다.
 */

/** A4 가로 인쇄 영역: 297mm 에서 좌우 여백 10mm 씩 뺀 폭 (96dpi 기준 px) */
const PRINT_AREA_WIDTH_PX = ((297 - 20) / 25.4) * 96;

/** 이보다 작게 줄이면 글씨를 읽을 수 없다 — 넘치더라도 여기서 멈춘다 */
const MIN_ZOOM = 0.4;

const GRID_SELECTOR = ".dx-datagrid";
const ZOOM_VAR = "--print-zoom";

function eachGrid(fn: (grid: HTMLElement) => void): void {
  document.querySelectorAll<HTMLElement>(GRID_SELECTOR).forEach(fn);
}

function applyPrintZoom(): void {
  eachGrid((grid) => {
    const width = grid.scrollWidth;
    if (!width) return;
    const zoom = Math.max(MIN_ZOOM, Math.min(1, PRINT_AREA_WIDTH_PX / width));
    // 1 이면 굳이 건드리지 않는다 (이미 들어가는 그리드)
    if (zoom >= 1) return;
    grid.style.setProperty(ZOOM_VAR, String(zoom));
  });
}

function clearPrintZoom(): void {
  eachGrid((grid) => grid.style.removeProperty(ZOOM_VAR));
}

/** 앱 시작 시 한 번 호출한다. */
export function registerPrintZoom(): void {
  window.addEventListener("beforeprint", applyPrintZoom);
  window.addEventListener("afterprint", clearPrintZoom);
}
