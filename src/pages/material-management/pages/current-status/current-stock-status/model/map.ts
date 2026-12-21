import type {
  InaudStkDtlListItem,
  InaudStkListItem,
  InaudStkLocListItem,
} from "../api";
import type { InaudRow, ItemRow, WarehouseStockRow } from "./types";

/**
 * 서버가 값 대신 자리표시자를 보내는 경우가 있어 함께 걸러 낸다.
 * 전월이월 줄의 실제 응답 (2026-09-04, itmCd=MAT002/locCd=100/fmDt=202608):
 *   inaudDt "        " (공백 8칸) · inaudCd "????" · inaudNm "????"
 * `rtnMsg` 의 `조회 완료` 는 멀쩡히 오므로 인코딩 문제가 아니라 서버가 실제로
 * 물음표를 담아 보낸다. 그대로 두면 화면에 `????` 가 찍힌다.
 * 전월이월 줄의 수불유형을 무엇으로 채울지 김경식에게 확인 중.
 */
const toText = (v?: string | number | null): string => {
  if (v === null || v === undefined) return "";
  const text = String(v).trim();
  return /^\?+$/.test(text) ? "" : text;
};

/**
 * 수량은 대부분 문자열로 온다 (`stkQty` 만 숫자). 지수 표기도 섞여 온다
 * — 위 응답의 `befQty` 가 `"0E-13"` 이었다. `Number` 가 그대로 처리한다.
 */
const toNum = (v?: string | number | null): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const mapItem = (item: InaudStkListItem, index: number): ItemRow => ({
  id: toText(item.itmCd) || String(index),
  turn: toText(item.rn ?? index + 1),
  productNumber: toText(item.itmCd),
  productName: toText(item.itmNm),
  standard: toText(item.itmSzNm),
  currentStock: toNum(item.itmQty),
});

/**
 * 수불 한 줄. 응답에 키가 없어 순서로 만든다 — 같은 날 같은 유형이
 * 여러 줄 올 수 있어 날짜만으로는 겹친다.
 *
 * `상대창고` 는 응답에 대응하는 필드가 없다 (창고는 locCd/locNm 하나뿐).
 * 컬럼은 시안에 있어 두고 값은 비워 둔다 — 김경식에게 확인 중.
 */
export const mapInaud = (
  item: InaudStkDtlListItem,
  index: number,
): InaudRow => ({
  id: [toText(item.inaudDt), toText(item.inaudCd), index].join("::"),
  inaudDate: toText(item.inaudDt),
  inaudType: toText(item.inaudNm),
  carriedOver: toNum(item.befQty),
  inQuantity: toNum(item.inQty),
  outQuantity: toNum(item.outQty),
  stockQuantity: toNum(item.stkQty),
  warehouse: toText(item.locNm || item.locCd),
  counterWarehouse: "",
  customer: toText(item.coNm || item.coNo),
  note: toText(item.inaudRmk),
});

export const mapWarehouseStock = (
  item: InaudStkLocListItem,
  index: number,
): WarehouseStockRow => ({
  id: toText(item.locCd) || String(index),
  warehouse: toText(item.locNm || item.locCd),
  currentStock: toNum(item.itmQty),
});
