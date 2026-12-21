import type { QltSlOutInspListItem } from "@/entities/qlt-out-insp";
import type { InspectionVerdict, ShippingInspectionStatusRow } from "./types";

const toNumber = (value: string | null) => {
  if (value === null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const toVerdict = (flg: string | null): InspectionVerdict => {
  if (!flg) return "WAIT";
  if (flg === "Y" || flg === "N") return flg;
  return "OTHER";
};

/**
 * 목록 한 건 → 화면 한 줄 ([1703] 수입검사 현황과 같은 방식).
 * - 수주번호 · 수주수량: `slRlseNo` · `slItmQty` (조회기간도 수주일자 `slRlseDt`)
 * - 판정: 코드(`inspFlg`)로 색을 고르고 글자는 서버 이름(`gbn` — 합격 / 불합격 / 시험중)
 */
export const toShippingInspectionStatusRow = (
  item: QltSlOutInspListItem,
): ShippingInspectionStatusRow => {
  const verdict = toVerdict(item.inspFlg);
  return {
    id: `${item.slRlseNo}-${item.slRlseSeq}`,
    salesOrderNo: item.slRlseNo ?? "",
    client: item.coNm ?? "",
    itemCode: item.slItmCd ?? "",
    itemName: item.itmNm ?? "",
    spec: item.itmSzNm ?? "",
    inspectionDate: (item.inspDt ?? "").slice(0, 10),
    unit: item.uomNm ?? "",
    orderQty: toNumber(item.slItmQty),
    goodQty: null,
    verdict,
    verdictText: item.gbn || (verdict === "WAIT" ? "검사대기" : (item.inspFlg ?? "")),
  };
};

/** 조회단 `검색` — 받은 목록에서 바로 거른다 (서버 검색 없음) */
export const matchesSearch = (row: ShippingInspectionStatusRow, term: string) =>
  [
    row.salesOrderNo,
    row.client,
    row.itemCode,
    row.itemName,
    row.spec,
    row.verdictText,
  ]
    .join(" ")
    .toLowerCase()
    .includes(term);
