import type { CdCoCallItem } from "./types";

export type MakeCoLookupItem = {
  name: string;
  code: string;
};

function asRecord(row: unknown): Record<string, unknown> {
  return row && typeof row === "object" ? (row as Record<string, unknown>) : {};
}

function pickStr(row: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const v = row[key];
    if (v != null && String(v).trim() !== "") {
      return String(v).trim();
    }
  }
  return "";
}

/** `GET /cd/co-call` → 제작업체 Lookup (`coCd` / `coNm`) */
export function mapCoCallToMakeCoLookup(
  list: CdCoCallItem[] | undefined,
): MakeCoLookupItem[] {
  const map = new Map<string, string>();
  for (const row of list ?? []) {
    const r = asRecord(row);
    const code = pickStr(r, "coCd", "CO_CD", "makeCoCd", "MAKE_CO_CD");
    if (!code) continue;
    const name =
      pickStr(r, "coNm", "CO_NM", "makeCoNm", "MAKE_CO_NM") || code;
    map.set(code, name);
  }
  return Array.from(map.entries())
    .sort(([, a], [, b]) => a.localeCompare(b))
    .map(([code, name]) => ({ code, name }));
}
