import type { BomListItem } from "../api/types";

/**
 * 품번 `cmpoCd` 의 구성품으로 넣으면 순환 BOM 이 되는 품번들 — 자기 자신과,
 * 다단계 BOM 에서 그 품번 위에 있는 모든 상위 품번.
 *
 * 2026-10-19: cy001 의 하위인 MAT001 에 cy001 을 넣자 cy001 → MAT001 → cy001
 * 순환이 저장됐다 (112233 → 112233 도 이미 있었다). 같은 품번이 트리 여러 곳에
 * 나올 수 있으니 나오는 자리마다 위로 올라가며 모은다.
 *
 * 화면에 보이는 트리만 본다 — 트리 밖 BOM 으로 생기는 순환은 백엔드가 막아야 한다.
 */
export function cyclicItemCodes(
  rows: BomListItem[],
  cmpoCd: string,
): Set<string> {
  const codes = new Set<string>();
  if (!cmpoCd) return codes;
  codes.add(cmpoCd);

  const byKey = new Map(rows.map((row) => [row.cmpoCd1, row]));
  for (const row of rows) {
    if (row.cmpoCd !== cmpoCd) continue;
    // 이미 순환이 저장된 데이터도 있어 들른 행은 다시 보지 않는다
    const visited = new Set<string>([row.cmpoCd1]);
    let parent = byKey.get(row.assyCd1);
    while (parent && !visited.has(parent.cmpoCd1)) {
      visited.add(parent.cmpoCd1);
      codes.add(parent.cmpoCd);
      parent = byKey.get(parent.assyCd1);
    }
  }
  return codes;
}
