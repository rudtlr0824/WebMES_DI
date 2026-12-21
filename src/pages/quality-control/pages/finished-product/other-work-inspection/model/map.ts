import type { QltEtcInspListItem } from "@/entities/qlt-etc-insp";
import type { WorkOrderRow } from "./types";

const toNumber = (value: string | null) => {
  if (value === null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

/** 판정 이름 — 서버 이름(gbn)이 없을 때만 코드로 정한다 ([1700] 수입검사와 같은 이름) */
const JUDGMENT_NAME: Record<string, string> = {
  Y: "적합",
  N: "부적합",
  Z: "시험대기",
};

export const toWorkOrderRows = (items: QltEtcInspListItem[]): WorkOrderRow[] =>
  items.map((item) => ({
    id: `${item.lotDivNo}-${item.lotDivSeq}`,
    lotDivNo: item.lotDivNo,
    lotDivSeq: Number(item.lotDivSeq),
    workOrderNumber: item.lotDivNo,
    itemNumber: item.itmCd ?? "",
    itemName: item.itmNm ?? "",
    spec: item.itmSzNm ?? "",
    unit: item.uomNm ?? "",
    workOrderQty: toNumber(item.lotDivQty),
    actualQty: toNumber(item.prodGdQty),
    goodQty: toNumber(item.gdQty),
    defectiveQty: toNumber(item.badQty),
    inspectionDate: (item.inspDt ?? "").slice(0, 10),
    inspFlg: item.inspFlg ?? "",
    judgment: item.gbn || JUDGMENT_NAME[item.inspFlg ?? "Z"] || (item.inspFlg ?? ""),
    remark: item.inspDesc ?? "",
    mtrlMakeDt: item.mtrlMakeDt,
    lotNo: item.lotNo,
  }));

/** 조회단 `검색` — 받은 목록에서 바로 거른다 (서버 검색 없음) */
export const matchesSearch = (row: WorkOrderRow, term: string) =>
  [row.workOrderNumber, row.itemNumber, row.itemName, row.spec, row.judgment, row.remark]
    .join(" ")
    .toLowerCase()
    .includes(term);

/** 품질검사 판정 — 코드 Y/N 을 보낸다 */
export const JUDGEMENT_OPTIONS = [
  { label: "적합", value: "Y" },
  { label: "부적합", value: "N" },
];
