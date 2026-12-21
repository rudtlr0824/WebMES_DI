import type { QltTmpListItem } from "@/entities/qlt-tmp";
import type { InspectionVerdict, MaterialInspectionRow } from "./types";

export const toNumber = (value: string | null) => {
  if (value === null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

export const toVerdict = (flg: string | null): InspectionVerdict => {
  if (!flg || flg === "Z") return "WAIT";
  if (flg === "Y" || flg === "N" || flg === "M") return flg;
  return "OTHER";
};

/** 판정 이름 — 경식님 2026-10-23: 서버 이름(`gbn`, 예: `무검사`) 대신 이 이름으로 보인다 */
export const VERDICT_LABEL: Partial<Record<InspectionVerdict, string>> = {
  Y: "적합",
  N: "부적합",
  M: "무검사품",
  WAIT: "시험대기",
};

/**
 * 목록 한 건 → 화면 한 줄. 판정은 [1703] 수입검사 현황과 같다 — 색과 이름은 코드(`inspFlg`)로
 * 정하고 (VERDICT_LABEL), 모르는 코드만 서버 이름(`gbn`)을 쓴다.
 */
export const toMaterialInspectionRow = (
  item: QltTmpListItem,
): MaterialInspectionRow => {
  const verdict = toVerdict(item.inspFlg);
  return {
    id: `${item.inaudTmpNo}-${item.inaudTmpSeq}`,
    receiptDate: item.inaudDt ?? "",
    orderNo: item.purOrdNo ?? "",
    sequence: item.purOrdSeq ?? "",
    itemCode: item.itmCd ?? "",
    itemName: item.itmNm ?? "",
    specification: item.itmSzNm ?? "",
    unit: item.uomNm ?? "",
    quantity: toNumber(item.itmQty),
    goodQuantity: toNumber(item.gdQty),
    defectQuantity: toNumber(item.badQty),
    verdict,
    verdictText: VERDICT_LABEL[verdict] ?? (item.gbn || item.inspFlg || ""),
    decisionDate: item.inspDt ?? "",
    remarks: item.itmRmk ?? "",
    customerCode: item.coCd ?? "",
    customerName: item.coNm ?? "",
    source: item,
  };
};

/** 판정 색 — 적합 #10C469 · 부적합 #FF5B5B · 시험대기 #F9C851 ([1703] 과 같다), 무검사품과 그 밖은 회색 */
export const VERDICT_COLOR: Record<InspectionVerdict, string> = {
  Y: "#10C469",
  N: "#FF5B5B",
  M: "#666666",
  WAIT: "#F9C851",
  OTHER: "#666666",
};
