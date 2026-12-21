import type { QltSlOutInspListItem } from "@/entities/qlt-out-insp";
import type { ShippingInspectionRow } from "./types";

const toNumber = (value: string | null) => {
  if (value === null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

/** 목록 한 건 → 화면 한 줄. 수주번호 · 순번이 없는 건은 저장할 수 없어 뺀다 */
export const toShippingInspectionRows = (
  items: QltSlOutInspListItem[],
): ShippingInspectionRow[] =>
  items
    .filter((item) => item.slRlseNo && item.slRlseSeq !== null)
    .map((item) => ({
      id: `${item.slRlseNo}-${item.slRlseSeq}`,
      slRlseNo: item.slRlseNo ?? "",
      slRlseSeq: item.slRlseSeq ?? 0,
      orderNumber: item.slRlseNo ?? "",
      client: item.coNm ?? "",
      itemNumber: item.slItmCd ?? "",
      itemName: item.itmNm ?? "",
      spec: item.itmSzNm ?? "",
      inspectionDate: (item.inspDt ?? "").slice(0, 10),
      unit: item.uomNm ?? "",
      orderQty: toNumber(item.slItmQty),
      // 양품수량은 목록에 아직 없다 (검사수량도 오지 않는다)
      goodQty: null,
      defectiveQty: toNumber(item.badQty),
      inspFlg: item.inspFlg ?? "",
      verdict: item.gbn ?? "",
      remark: item.slItmRmk ?? "",
    }));

/** 조회단 `검색` — 받은 목록에서 바로 거른다 (서버 검색 없음) */
export const matchesSearch = (row: ShippingInspectionRow, term: string) =>
  [
    row.orderNumber,
    row.client,
    row.itemNumber,
    row.itemName,
    row.spec,
    row.verdict,
    row.remark,
  ]
    .join(" ")
    .toLowerCase()
    .includes(term);

/** 품질검사 판정 — 코드 Y/N 을 보내고 이름은 목록의 검사결과명과 같다 */
export const JUDGEMENT_OPTIONS = [
  { label: "합격", value: "Y" },
  { label: "불합격", value: "N" },
];
