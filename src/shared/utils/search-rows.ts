/**
 * 조회단 `검색` 칸으로 목록을 거른다 — 목록 API 에 검색어 파라미터가 없어 받은 행을
 * 화면에서 거르는 화면이 쓴다 (Khasan 검수3 #66 "모든 메뉴의 조회단에 검색").
 *
 * 주어진 칸 가운데 하나라도 검색어를 품으면 남긴다 (대소문자 · 앞뒤 공백 무시).
 * 검색어가 비면 목록을 그대로 돌려준다.
 */
export function filterRowsBySearch<TRow>(
  rows: readonly TRow[],
  search: string,
  fields: readonly (keyof TRow)[],
): TRow[] {
  const term = search.trim().toLowerCase();
  if (!term) return rows as TRow[];
  return rows.filter((row) =>
    fields.some((field) =>
      String(row[field] ?? "")
        .toLowerCase()
        .includes(term),
    ),
  );
}
