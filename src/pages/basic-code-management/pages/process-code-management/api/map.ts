import type { ProcessCode } from "../model/types";
import type { CdRoutListItem, CdRoutUpdatePayload, CdRoutWritePayload } from "./types";

/**
 * UI ↔ API (dizayn kalitlari):
 * - ROUT_ORD_SEQ / 순서 → `routOrdSeq` | `rn`
 * - ROUT_CD / 공정코드 → `routCd`
 * - ROUT_NM / 공정명 → `routNm`
 * - LOC_CD / 작업장 → `locCd`
 * - 비고 → `routRmk` (ROUT_RMK)
 */
export function mapRoutApiToRow(item: CdRoutListItem): ProcessCode {
  const routCd = item.routCd ?? "";
  const seq = item.routOrdSeq ?? item.rn ?? 0;
  const rmk = item.routRmk;
  const locCd = item.locCd == null ? "" : String(item.locCd).trim();
  return {
    id: routCd || `row-${seq}-${item.rn ?? ""}`,
    routOrdSeq: seq,
    routCd,
    routNm: item.routNm ?? "",
    locCd,
    routRmk: rmk == null ? "" : String(rmk),
  };
}

export function rowToRoutWritePayload(row: ProcessCode): CdRoutWritePayload {
  return {
    routOrdSeq: row.routOrdSeq,
    routCd: row.routCd.trim(),
    routNm: row.routNm.trim(),
    locCd: row.locCd.trim(),
    routRmk: row.routRmk.trim(),
  };
}

/** PUT `/cd/rout` — `basic-code.md` (Rout update): `deltFlg` majburiy */
export function rowToRoutUpdatePayload(row: ProcessCode): CdRoutUpdatePayload {
  return {
    ...rowToRoutWritePayload(row),
    deltFlg: "N",
  };
}
