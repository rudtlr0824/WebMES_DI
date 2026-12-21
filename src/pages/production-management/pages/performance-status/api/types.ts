/** `GET /man/jb/history` — query (백엔드 D1, 2026-10-09) */
export type JbHistoryParams = {
  /** 지시일자 조회 시작일 YYYY-MM-DD */
  fmDt: string;
  /** 지시일자 조회 종료일 YYYY-MM-DD */
  toDt: string;
  /** 작업지시번호 · 품번 · 품명 · 주문번호 통합 검색어 */
  search?: string;
};

/** `GET /man/jb/history` — 실적현황 한 줄 (Swagger `JbHistItem`) */
export type JbHistoryItem = {
  ordDt?: string | null;
  jbOrdNo?: string | null;
  /** 현황 코드 — 100 생산대기 / 200 생산중 / 300 생산완료 */
  jbStatus?: string | null;
  itmCd?: string | null;
  itmNm?: string | null;
  itmSzNm?: string | null;
  uomNm?: string | null;
  ordNo?: string | null;
  ordQty?: string | number | null;
  prodQty?: string | number | null;
  coNm?: string | null;
  remark?: string | null;
};
