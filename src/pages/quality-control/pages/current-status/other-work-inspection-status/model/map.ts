import type { QltEtcInspListItem } from "@/entities/qlt-etc-insp";
import type { InspectionResultRow } from "./types";

const toNumber = (value: string | null) => {
  if (value === null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

/** 판정 이름 — 서버 이름(gbn)이 없을 때만 코드로 정한다 */
const JUDGMENT_NAME: Record<string, string> = {
  Y: "적합",
  N: "부적합",
  Z: "시험대기",
};

/** 판정 색 — 적합 #10C469 · 부적합 #FF5B5B · 시험대기 #F9C851 ([1703] · [1704] 와 같다) */
const JUDGMENT_COLOR: Record<string, string> = {
  Y: "#10C469",
  N: "#FF5B5B",
};

export const toInspectionResultRows = (items: QltEtcInspListItem[]): InspectionResultRow[] =>
  items.map((item) => ({
    id: `${item.lotDivNo}-${item.lotDivSeq}`,
    workOrderNo: item.lotDivNo,
    itemCode: item.itmCd ?? "",
    itemName: item.itmNm ?? "",
    spec: item.itmSzNm ?? "",
    unit: item.uomNm ?? "",
    workOrderQty: toNumber(item.lotDivQty),
    actualQty: toNumber(item.prodGdQty),
    goodQty: toNumber(item.gdQty),
    defectiveQty: toNumber(item.badQty),
    judgment: item.gbn || JUDGMENT_NAME[item.inspFlg ?? "Z"] || (item.inspFlg ?? ""),
    remark: item.inspDesc ?? "",
    judgmentColor: JUDGMENT_COLOR[item.inspFlg ?? ""] ?? "#F9C851",
  }));

/** 조회단 `검색` — 받은 목록에서 바로 거른다 (서버 검색 없음) */
export const matchesSearch = (row: InspectionResultRow, term: string) =>
  [row.workOrderNo, row.itemCode, row.itemName, row.spec, row.judgment, row.remark]
    .join(" ")
    .toLowerCase()
    .includes(term);
