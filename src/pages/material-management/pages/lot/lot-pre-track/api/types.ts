/**
 * [1620] LOT 추적(정) API.
 *
 * 세 엔드포인트 모두 `{rtnCd, rtnMsg, data}` 봉투로 온다.
 */

/** `GET /inaud/lot/pre-track` — 마스터 `수주 목록` */
export type LotPreTrackParams = {
  /**
   * 지시일자 — `YYYYMMDD` 여야 한다.
   * `2025-01-01` 로 보내면 422 가 온다 ("String should have at most 8 characters",
   * 2026-09-08 확인).
   */
  prodPlnDt: string;
};

export type LotPreTrackItem = {
  /** 수주번호 */
  slRlseNo: string;
  /** 거래처 */
  coNm?: string | null;
};

/** `GET /inaud/lot/pre-track/product/list` — 디테일 1 `작업지시 목록` */
export type LotPreTrackProductListParams = {
  slRlseNo: string;
};

export type LotPreTrackProductListItem = {
  chnlCd?: string | null;
  /** 작업지시번호 */
  lotDivNo: string;
  /** 순번 */
  lotDivSeq: number;
  itmCd: string;
  itmNm?: string | null;
  itmSzNm?: string | null;
  /** 수량 — 문자열로 온다 (`"150.00"`) */
  lotDivQty?: string | null;
  /** 비고 */
  lotDivRmk?: string | null;
  prodOrdNo?: string | null;
  /** 아래 `LOT 목록` 을 부를 때 쓰는 값이다 */
  ordNo: string;
  ordSeq: number;
};

/** `GET /inaud/lot/pre-track/lot/list` — 디테일 2 `LOT 목록`. 둘 다 필수다 */
export type LotPreTrackLotListParams = {
  ordNo: string;
  ordSeq: number;
};

export type LotPreTrackLotListItem = {
  itmCd: string;
  itmNm?: string | null;
  itmSzNm?: string | null;
  /** 출고일 */
  inaudDt?: string | null;
  /** 불출수량 */
  inaudQty?: string | null;
  lotNo: string;
  /** 입고일 */
  inDt?: string | null;
};
