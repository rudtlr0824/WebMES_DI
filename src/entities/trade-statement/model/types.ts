/** `GET /sal/trd/stmt/list` 조회 조건 — 출고일자 기간 (둘 다 필수), 거래처는 비우면 전체 */
export type TradeStatementListParams = {
  fmDt: string;
  toDt: string;
  coNo?: string;
};

/**
 * 거래명세서 목록 한 줄 = 판매출고 상세 한 건 (출고번호 + 출고순번).
 * 수량 · 금액은 Decimal 문자열로 온다 (예: "100000.000").
 */
export type TradeStatementItem = {
  rn: number;
  insrlNo: string;
  insrlSeq: string;
  slRlseNo: string | null;
  slRlseDt: string | null;
  inaudDt: string | null;
  coNo: string | null;
  coNm: string | null;
  itmCd: string | null;
  itmNm: string | null;
  slItmQty: string | null;
  inaudQty: string | null;
  itmPrc: string | null;
  supplyAmt: string | null;
  taxAmt: string | null;
  totalAmt: string | null;
  inaudRmk: string | null;
};

/** 다른 목록 API 와 달리 `rtnCd` · `data` 없이 `items` 만 온다 */
export type TradeStatementListResponse = {
  items: TradeStatementItem[];
};
