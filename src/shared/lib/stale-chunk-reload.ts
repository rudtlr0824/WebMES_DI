/**
 * 배포 뒤 옛 청크를 찾다 실패하면 한 번 새로고침한다.
 *
 * 배포(rsync --delete)는 이전 빌드의 `assets/*.js` 를 지운다. 배포 전에 열어 둔
 * 화면은 옛 index 를 들고 있어서, 아직 열지 않은 메뉴를 누르면 이미 없어진
 * 이름의 청크를 불러오다 "Failed to fetch dynamically imported module" 오류
 * 화면이 떴다 (2026-10-07, 머지 직후 공지사항). 새로고침하면 새 index 와 새
 * 청크를 받으므로, Vite 가 알려 주는 `vite:preloadError` 에서 바로 새로고침한다.
 * 탭 목록·활성 탭은 sessionStorage 에 있어 새로고침 뒤에도 그대로 열린다.
 *
 * 새로고침 직후에도 또 실패하면 서버 쪽 문제이므로 되풀이하지 않고 기존 오류
 * 화면(RouteErrorBoundary)을 보여 준다.
 */

const RELOADED_AT_KEY = "stale-chunk-reloaded-at";

/** 이 시간 안에 다시 실패하면 새로고침으로 풀리는 문제가 아니다 */
const RETRY_WINDOW_MS = 10_000;

function handlePreloadError(event: Event): void {
  const last = Number(sessionStorage.getItem(RELOADED_AT_KEY) ?? 0);
  if (Date.now() - last < RETRY_WINDOW_MS) return;

  event.preventDefault();
  sessionStorage.setItem(RELOADED_AT_KEY, String(Date.now()));
  window.location.reload();
}

/** 앱 시작 시 한 번 호출한다. */
export function registerStaleChunkReload(): void {
  window.addEventListener("vite:preloadError", handlePreloadError);
}
