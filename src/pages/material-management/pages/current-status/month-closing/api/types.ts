/**
 * [1618] 월재고마감 API.
 *
 * 조회는 `{rtnCd, rtnMsg, data}` 봉투로 오고, 마감처리는 프로시저 결과를
 * 그대로 돌려준다.
 */

/** `GET /inaud/month-closing/list` — 목록. `fmDt` 는 `YYYYMM` 6자리다 */
export type MonthClosingListParams = {
  /** 조회월 `YYYYMM` (예: `202608`) */
  fmDt: string;
};

/**
 * 응답에는 시안에 없는 항목도 함께 온다 — 입고기타(`ie*`)·출고기타(`oe*`) 와
 * 항목별 단가(`*Prc`)·금액(`*Amt`). 김경식 2026-09-08: "시안대로 8개만 표시
 * 부탁드립니다" — 그래서 타입에는 두되 화면에는 올리지 않는다.
 */
export type MonthClosingListItem = {
  rn: number;
  areaCd?: string | null;
  /** 분류 */
  itmGrpClssNm?: string | null;
  /** 품번 (시안의 `일반코드` — 김경식 2026-09-08 요청으로 이름만 바꿨다) */
  itmCd: string;
  itmNm?: string | null;
  itmSzNm?: string | null;
  /** 전월이월 */
  befQty?: string | null;
  befPrc?: string | null;
  befAmt?: string | null;
  /** 입고수량 */
  inQty?: string | null;
  inPrc?: string | null;
  inAmt?: string | null;
  /** 입고기타 */
  ieQty?: string | null;
  iePrc?: string | null;
  ieAmt?: string | null;
  /** 출고수량 */
  outQty?: string | null;
  outPrc?: string | null;
  outAmt?: string | null;
  /** 출고기타 */
  oeQty?: string | null;
  oePrc?: string | null;
  oeAmt?: string | null;
  /** 월말재고 */
  stkQty?: string | null;
  stkPrc?: string | null;
  stkAmt?: string | null;
};

/** `POST /inaud/stock/month-closing` — 마감처리. `fmDt` 는 `^\d{6}$` 다 */
export type MonthClosingRequest = {
  fmDt: string;
};

export type MonthClosingResponse = {
  /**
   * 기존 마감 프로시저(`SP_SUBULCLOSE_KSTD`)의 반환값.
   * 성공/실패 규약은 문서에 없다 — SQL 관례대로 음수만 실패로 본다.
   */
  rValue: number;
  fmDt: string;
  chnlCd: string;
};
