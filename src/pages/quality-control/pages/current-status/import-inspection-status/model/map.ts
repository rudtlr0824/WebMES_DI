import type { QltTmpListItem } from "@/entities/qlt-tmp";
import type { ImportInspectionRow, InspectionVerdict } from "./types";

const toNumber = (value: string | null) => {
  if (value === null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const toVerdict = (flg: string | null): InspectionVerdict => {
  if (!flg || flg === "Z") return "WAIT";
  if (flg === "Y" || flg === "N" || flg === "M") return flg;
  return "OTHER";
};

/** 판정 이름 — 경식님 2026-10-23: 서버 이름(`gbn`) 대신 이 이름으로 보인다 */
const VERDICT_LABEL: Partial<Record<InspectionVerdict, string>> = {
  Y: "적합",
  N: "부적합",
  M: "무검사품",
  WAIT: "시험대기",
};

/**
 * 목록 한 건 → 화면 한 줄.
 * - 판정: 코드(`inspFlg`)로 색과 이름을 정한다 — Y 적합 · N 부적합 · M 무검사품 ·
 *   Z · 비어 있음 시험대기 (경식님 2026-10-23). 모르는 코드만 서버 이름(`gbn`)
 * - 발주순번 · 가입고번호 · 가입고순번: `purOrdSeq` · `inaudTmpNo` · `inaudTmpSeq`
 * - 수량은 `"100.000000"` 같은 문자열로 와서 숫자로 바꾼다
 */
export const toImportInspectionRow = (
  item: QltTmpListItem,
): ImportInspectionRow => {
  const verdict = toVerdict(item.inspFlg);
  return {
    id: `${item.inaudTmpNo}-${item.inaudTmpSeq}`,
    inaudDate: item.inaudDt ?? "",
    orderNumber: item.purOrdNo ?? "",
    orderSeq: item.purOrdSeq ?? "",
    inaudNumber: item.inaudTmpNo ?? "",
    inaudSeq: String(item.inaudTmpSeq ?? ""),
    itemCode: item.itmCd ?? "",
    itemName: item.itmNm ?? "",
    spec: item.itmSzNm ?? "",
    unit: item.uomNm ?? "",
    qty: toNumber(item.itmQty),
    goodQty: toNumber(item.gdQty),
    defectiveQty: toNumber(item.badQty),
    verdict,
    verdictText: VERDICT_LABEL[verdict] ?? (item.gbn || item.inspFlg || ""),
    verdictDate: item.inspDt ?? "",
    remark: item.itmRmk ?? "",
  };
};
