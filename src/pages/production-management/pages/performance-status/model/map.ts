import { formatNumber } from "@/shared/utils";
import type { JbHistoryItem } from "../api";
import type { PerformanceStatusRow } from "./types";

/** 현황 코드 → 화면 이름 (백엔드 D1 답변 2026-10-09) */
const STATUS_NAME: Record<string, string> = {
  "100": "생산대기",
  "200": "생산중",
  "300": "생산완료",
};

const toText = (v: unknown): string => String(v ?? "").trim();

export function mapJbHistoryItemToRow(
  item: JbHistoryItem,
  index: number,
): PerformanceStatusRow {
  const status = toText(item.jbStatus);
  return {
    id: index + 1,
    instructionDate: toText(item.ordDt).slice(0, 10),
    workOrderNumber: toText(item.jbOrdNo),
    // 이름으로 오면 그대로 둔다
    currentStatus: STATUS_NAME[status] ?? status,
    productNumber: toText(item.itmCd),
    productName: toText(item.itmNm),
    standard: toText(item.itmSzNm),
    unit: toText(item.uomNm),
    orderNumber: toText(item.ordNo),
    indicatedQuantity: formatNumber(item.ordQty, "quantity"),
    performanceQuantity: formatNumber(item.prodQty, "quantity"),
    businessPartner: toText(item.coNm),
    note: toText(item.remark),
  };
}
