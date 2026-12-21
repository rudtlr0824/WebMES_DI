/**
 * [1619] LOT 재고 API.
 *
 * 세 엔드포인트 모두 `{rtnCd, rtnMsg, data}` 봉투로 온다.
 * 수량은 문자열로 오고, 수불내역의 `stkQty` 만 숫자다.
 */

/** `GET /inaud/lot/stock/mast` — 마스터 `품목 목록`. 파라미터가 없다 */
export type LotStockMastItem = {
  itmCd: string;
  itmNm?: string | null;
  itmSzNm?: string | null;
  /** 재고 — LOT 별 입고와 출고의 차이를 품목별로 합산한 값 */
  stkQty?: string | null;
};

/** `GET /inaud/lot/stock/list` — 디테일 1 `LOT 목록` */
export type LotStockListParams = {
  itmCd: string;
};

export type LotStockListItem = {
  lotNo: string;
  inQty?: string | null;
  outQty?: string | null;
  /** 재고 */
  stkQty?: string | null;
  /** 입고일자 */
  inDt?: string | null;
  /** 비고 — 김연식 2026-09-16: "remark 필드를 사용하시면 됩니다" */
  remark?: string | null;
};

/** `GET /inaud/lot/stock/list/detail` — 디테일 2 `LOT 수불내역`. 둘 다 필수다 */
export type LotStockDetailParams = {
  itmCd: string;
  lotNo: string;
};

export type LotStockDetailItem = {
  /** 일자 */
  inaudDt?: string | null;
  inQty?: string | null;
  outQty?: string | null;
  /** 재고수량 — 이것만 숫자로 온다 */
  stkQty: number;
  /** 거래처 */
  coNm?: string | null;
};
