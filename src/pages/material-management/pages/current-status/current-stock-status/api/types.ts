/**
 * [1617] 현재고현황 API.
 *
 * 김경식 2026-08-28 Discord: "현재고현황 관련 API 배포 해뒀습니다".
 * 세 엔드포인트 모두 `{rtnCd, rtnMsg, data}` 봉투로 온다 (`items` 가 아니다).
 */

/** `GET /inaud/stock/list` — 왼쪽 `품목 목록` */
export type InaudStkListParams = {
  /** 창고/위치코드 — 미입력 시 전체 */
  locCd?: string;
  /** 품목분류코드 — 미입력 시 전체 */
  itmGrpClssCd?: string;
  /** 현 재고 0 포함 여부 — `Y` 포함 / `N` 제외 */
  chk?: "Y" | "N";
};

export type InaudStkListItem = {
  rn: number;
  itmCd: string;
  itmNm?: string | null;
  itmSzNm?: string | null;
  /** 현재고수량 — 문자열로 온다 */
  itmQty?: string | null;
};

/** `GET /inaud/stock/detail/list` — 오른쪽 위 `수불 목록`. 창고는 빼면 전체다 (검수3 #96) */
export type InaudStkDtlListParams = {
  itmCd: string;
  locCd?: string;
  /** 조회 시작월 `YYYYMM` */
  fmDt: string;
};

export type InaudStkDtlListItem = {
  inaudDt?: string | null;
  inaudCd?: string | null;
  /** 수불유형 */
  inaudNm?: string | null;
  /** 전월이월수량 */
  befQty: string;
  inQty?: string | null;
  outQty?: string | null;
  locCd?: string | null;
  locNm?: string | null;
  coNo?: string | null;
  coNm?: string | null;
  /** 재고수량 — 이것만 숫자로 온다 */
  stkQty: number;
  inaudRmk?: string | null;
};

/** `GET /inaud/stock/location/list` — 오른쪽 아래 `창고별 재고현황` */
export type InaudStkLocListParams = {
  itmCd: string;
};

export type InaudStkLocListItem = {
  locCd: string;
  locNm?: string | null;
  /** 현재고수량 — 문자열로 온다 */
  itmQty?: string | null;
};
