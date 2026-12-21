/**
 * [1621] LOT 추적(역) API.
 *
 * 세 엔드포인트 모두 `{rtnCd, rtnMsg, data}` 봉투로 온다.
 * 수량은 전부 문자열이다 (다른 `inaud` 화면과 같다).
 */

/** `GET /inaud/lot/back-track` — 마스터 `품목 목록`. 파라미터가 없다 */
export type LotBackTrackItem = {
  itmCd: string;
  itmNm?: string | null;
  itmSzNm?: string | null;
};

/** `GET /inaud/lot/back-track/lot/list` — 디테일 1 `보유 LOT 목록` */
export type LotBackTrackLotListParams = {
  itmCd: string;
};

export type LotBackTrackLotListItem = {
  lotNo: string;
  /** 입고수량 */
  inQty?: string | null;
  /** 출고수량 */
  outQty?: string | null;
  /** 재고 */
  stkQty?: string | null;
  /** 입고일자 */
  inDt?: string | null;
};

/** `GET /inaud/lot/back-track/use/list` — 디테일 2 `투입 LOT 목록`. 둘 다 필수다 */
export type LotBackTrackUseListParams = {
  itmCd: string;
  lotNo: string;
};

export type LotBackTrackUseListItem = {
  /** 거래처 */
  coNm?: string | null;
  /** 수주번호 */
  slRlseNo: string;
  /** 작업지시번호 */
  lotDivNo: string;
  itmCd: string;
  itmNm?: string | null;
  itmSzNm?: string | null;
  /** 생산수량 */
  inaudQty?: string | null;
};
