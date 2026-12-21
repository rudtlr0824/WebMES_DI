import type {
  CdItemGroupDetailItem,
  CdItemGroupListItem,
} from "./types";
import { toCodeOption } from "@/shared";
import type { SysCodeSelectOption } from "./map-sys-code-options";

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

/**
 * `GET /cd/item-group` → 물품대그룹 combo.
 *
 * 같은 엔드포인트를 품목그룹관리도 쓰는데, 거기서는 코드를
 * `itmGrpCd`(설명 `itmGrpNm`) 로 읽는다 — 즉 응답은 `n1st*` 가 아니라
 * `itmGrp*` 로 내려온다. 여기서 `n1st*` 만 보고 있었기 때문에 응답에 행이
 * 있어도 옵션이 하나도 만들어지지 않아 콤보가 "No data to display" 였다.
 * 두 이름을 모두 받는다 (2026-07-29 부자재 조회 안됨 건).
 */
export function mapItemGroupListToSelectOptions(
  list: CdItemGroupListItem[] | undefined,
): SysCodeSelectOption[] {
  const map = new Map<string, string>();
  for (const row of list ?? []) {
    const r = asRecord(row);
    const value = pickStr(
      r,
      "n1stItmGrpCd",
      "N1ST_ITM_GRP_CD",
      "n1st_itm_grp_cd",
      "itmGrpCd",
      "ITM_GRP_CD",
      "itm_grp_cd",
    );
    if (!value) continue;
    const name = pickStr(
      r,
      "n1stItmGrpNm",
      "N1ST_ITM_GRP_NM",
      "n1st_itm_grp_nm",
      "itmGrpNm",
      "ITM_GRP_NM",
      "itm_grp_nm",
    );
    map.set(value, name);
  }
  return Array.from(map.entries()).map(([code, name]) => toCodeOption(code, name));
}

/**
 * `GET /cd/item-group-detail` → 물품중그룹 combo.
 * 대그룹과 같은 이유로 `itmGrp*` 도 받는다 (품목그룹관리의 중분류 매핑과 동일).
 */
export function mapItemGroupDetailToSelectOptions(
  list: CdItemGroupDetailItem[] | undefined,
): SysCodeSelectOption[] {
  const map = new Map<string, string>();
  for (const row of list ?? []) {
    const r = asRecord(row);
    const value = pickStr(
      r,
      "n2ndItmGrpCd",
      "N2ND_ITM_GRP_CD",
      "n2nd_itm_grp_cd",
      "n2stItmGrpCd",
      "n2st_itm_grp_cd",
      "itmGrpCd",
      "ITM_GRP_CD",
      "itm_grp_cd",
    );
    if (!value) continue;
    const name = pickStr(
      r,
      "n2ndItmGrpNm",
      "N2ND_ITM_GRP_NM",
      "n2nd_itm_grp_nm",
      "n2stItmGrpNm",
      "n2st_itm_grp_nm",
      "itmGrpNm",
      "ITM_GRP_NM",
      "itm_grp_nm",
    );
    map.set(value, name);
  }
  return Array.from(map.entries()).map(([code, name]) => toCodeOption(code, name));
}
