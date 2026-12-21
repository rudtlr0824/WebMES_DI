/**
 * 서버가 주는 날짜를 화면 표기(`YYYY-MM-DD`)로 맞춘다.
 *
 * 같은 값이 엔드포인트마다 다른 모양으로 온다 — 2026-09-08 확인:
 *   GET /inaud/lot/stock/list           inDt "20260908"
 *   GET /inaud/lot/back-track/lot/list  inDt "2026-09-08"
 * 둘 다 `입고일자` 컬럼에 들어가서, 같은 LOT 이 화면마다 다르게 보였다.
 * 형식을 한쪽으로 맞춰 달라고 요청해 두었고(김경식), 답이 오기 전까지는
 * 화면에서 흡수한다.
 *
 * 모르는 모양은 손대지 않고 그대로 돌려준다 — 잘못 자르는 것보다 낫다.
 */
export function toDisplayDate(value?: string | number | null): string {
  if (value === null || value === undefined) return "";
  const text = String(value).trim();
  if (!text) return "";

  // `20260908`
  if (/^\d{8}$/.test(text)) {
    return `${text.slice(0, 4)}-${text.slice(4, 6)}-${text.slice(6, 8)}`;
  }

  // `2026-09-08`, `2026-09-08 13:20:00`, `2026-09-08T13:20:00` — 날짜 부분만
  const iso = text.match(/^(\d{4}-\d{2}-\d{2})/);
  if (iso) return iso[1];

  // `2026/09/08`
  const slashed = text.match(/^(\d{4})\/(\d{2})\/(\d{2})/);
  if (slashed) return `${slashed[1]}-${slashed[2]}-${slashed[3]}`;

  return text;
}
