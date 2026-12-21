import type { BomExplosionResult } from "../api";
import type { Reverse } from "./types";

const toText = (v?: string | number | null): string =>
  v === null || v === undefined ? "" : String(v);

const toNum = (v?: number | string | null): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/**
 * `prodLvl` 은 `1......` 처럼 깊이를 점으로 표시해서 온다 — 숫자만 뽑는다.
 * 점은 들여쓰기용이라 그리드에서는 쓰지 않는다.
 */
const toLevel = (value?: string): number => {
  const digits = toText(value).match(/\d+/);
  return digits ? Number(digits[0]) : 0;
};

export const mapExplosionItemToRow = (
  item: BomExplosionResult,
  index: number,
): Reverse => ({
  id: `${item.mode.direction}:${item.mode.depth}:${toText(item.itmCd)}:${index}`,
  order: String(item.assySeq ?? index + 1).padStart(2, "0"),
  // 기준 품목 표기(`품번 품명 규격`) — 정전개는 상위, 역전개는 조회한 하위 품목
  topPartNumber: toText(item.itmOrdCd),
  level: toLevel(item.prodLvl),
  subPartNumber: toText(item.itmCd),
  subProductName: toText(item.itmNm),
  standard: toText(item.itmSzNm),
  configQuantity: toNum(item.inpQty),
  totalQuantity:
    item.totQty === undefined || item.totQty === null
      ? null
      : toNum(item.totQty),
});
