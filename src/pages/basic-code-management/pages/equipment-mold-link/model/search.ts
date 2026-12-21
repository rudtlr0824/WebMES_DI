import type { EquipmentRow, MoldRow } from "./types";

export function rowMatchesEquipmentSearch(row: EquipmentRow, term: string): boolean {
  if (!term) return true;
  const hay = [row.eqType, row.eqNo, row.eqNm].join(" ").toLowerCase();
  return hay.includes(term);
}

export function rowMatchesMoldSearch(row: MoldRow, term: string): boolean {
  if (!term) return true;
  const hay = [row.moldNo, String(row.moldSeq), row.moldNm, row.maker]
    .join(" ")
    .toLowerCase();
  return hay.includes(term);
}
