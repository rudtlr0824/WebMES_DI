/** `GET /inaud/igs/mast/list` — 수주 목록 (마스터, 조회 전용) */
export type IgsMastListItem = {
  rn?: number;
  /** 거래처코드 */
  slCoCd?: string | null;
  /** 거래처명 */
  coNm?: string | null;
  /** 수주번호 — 상세 조회 키 */
  slRlseNo: string;
  /** 수주일자 */
  slRlseDt?: string | null;
  /** 납기일자 */
  dueFxDt?: string | null;
};

/** `GET /inaud/igs/detail/list` — 출고 대상 품목 */
export type IgsDetailListItem = {
  slRlseNo: string;
  /** 수주 상세 순번 */
  slRlseSeq: string;
  itmCd: string;
  itmNm?: string | null;
  itmSzNm?: string | null;
  uomNm?: string | null;
  /** 수주 품목 수량 */
  slItmQty?: string | null;
  /** 판매등록 가능 수량 */
  itmQty?: string | null;
  /** 잔여 수량 */
  rmnQty?: string | null;
  /** 수주 품목 단가 */
  slItmPrcVal?: string | null;
  /** 품목 합계금액 */
  itmAmt?: string | null;
  /** 수주 품목 비고 */
  slItmRmk?: string | null;
};

/** `POST /inaud/igs` — 판매등록 실행 */
export type IgsInsertBody = {
  slRlseDt: string;
  slRlseNo: string;
  slRlseSeq: number;
  /** 판매등록수량 — 화면의 `출고수량` */
  itmQty: number;
  slItmPrcVal?: number;
  itmAmt?: number;
  slItmRmk?: string | null;
  lotNo?: string | null;
};

/** `GET /inaud/igs/history` — 판매출고 내역 (판매등록이 끝난 수불 내역) */
export type IgsHistoryItem = {
  rn?: number;
  /** 수불번호 · 수불 상세 순번 — 삭제 API 에 함께 보낸다 */
  insrlNo: string;
  insrlSeq: string;
  coNo?: string | null;
  /** 거래처명 — 테스트 서버는 비어 오는 경우가 많다 */
  coNm?: string | null;
  /** 수주번호 및 순번 (`S251022-0001 / 1`) */
  slRlseNo?: string | null;
  slRlseDt?: string | null;
  /** 판매등록일자 — 화면의 `출고일자` */
  creDt?: string | null;
  itmCd?: string | null;
  itmNm?: string | null;
  itmSzNm?: string | null;
  uomNm?: string | null;
  /** 수주 품목 수량 */
  slItmQty?: string | null;
  /** 판매등록 수량 — 화면의 `출고수량` */
  itmQty?: string | null;
  rmnQty?: string | null;
  slItmPrcVal?: string | null;
  /** 공급가액 */
  itmPrc?: string | null;
  /** 부가세액 */
  slRtnItmTaxAmt?: string | null;
  /** 합계금액 */
  itmAmt?: string | null;
  /** 판매등록번호 및 순번 (`DO251023 / 5`) — 화면의 `판매번호` */
  slOrdNm?: string | null;
  slOrdNo?: string | null;
  slOrdSeq?: number | null;
  slItmRmk?: string | null;
};

/** `DELETE /inaud/igs/{sl_ord_no}/{sl_ord_seq}` — 판매등록 내역과 연결된 수불을 지운다 */
export type IgsDeleteParams = {
  slOrdNo: string;
  slOrdSeq: number | string;
  insrlNo: string;
  insrlSeq: number | string;
};

export type IgsWriteResponse = {
  rtnCd?: string;
  rtnMsg?: string;
};
