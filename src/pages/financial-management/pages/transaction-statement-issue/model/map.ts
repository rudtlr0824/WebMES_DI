import type { TradeStatementItem } from "@/entities/trade-statement";

/** 거래명세서 목록 한 줄 — 표 dataField 이름은 예전 화면 그대로 */
export type TradeStatementRow = {
  /** 출고번호 + 출고순번 — 한 줄을 가리키는 키 */
  id: string;
  turn: number;
  shipmentNumber: string;
  orderNumber: string;
  orderDate: string;
  deliveryDate: string;
  customerCode: string;
  correspondent: string;
  productNumber: string;
  productName: string;
  orderQuantity: number | null;
  shippingQuantity: number | null;
  unitPrice: number | null;
  supplyPrice: number | null;
  surtax: number | null;
  total: number | null;
  note: string;
  source: TradeStatementItem;
};

/** Decimal 문자열("100000.000") → 숫자, 비었으면 null */
const toNumber = (value: string | null) => {
  if (value === null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

export const toTradeStatementRow = (
  item: TradeStatementItem,
): TradeStatementRow => ({
  id: `${item.insrlNo}-${item.insrlSeq}`,
  turn: item.rn,
  shipmentNumber: item.insrlNo,
  orderNumber: item.slRlseNo ?? "",
  orderDate: item.slRlseDt ?? "",
  deliveryDate: item.inaudDt ?? "",
  customerCode: item.coNo ?? "",
  correspondent: item.coNm ?? "",
  productNumber: item.itmCd ?? "",
  productName: item.itmNm ?? "",
  orderQuantity: toNumber(item.slItmQty),
  shippingQuantity: toNumber(item.inaudQty),
  unitPrice: toNumber(item.itmPrc),
  supplyPrice: toNumber(item.supplyAmt),
  surtax: toNumber(item.taxAmt),
  total: toNumber(item.totalAmt),
  note: item.inaudRmk ?? "",
  source: item,
});

/** 조회단 `검색` — 받은 목록에서 바로 거른다 (서버 검색 없음) */
export const matchesSearch = (row: TradeStatementRow, term: string) =>
  [
    row.shipmentNumber,
    row.orderNumber,
    row.correspondent,
    row.productNumber,
    row.productName,
    row.note,
  ]
    .join(" ")
    .toLowerCase()
    .includes(term);
