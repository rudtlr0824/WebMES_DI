/**
 * INAUD_품목 입출고 — `ioCd` 로 입고(I)/출고(O) 두 화면이 같은 엔드포인트를 쓴다.
 * [8-1-3] 품목 기타입고 = "I", [8-2-3] 품목 기타출고 = "O".
 */
export type InaudIoCd = "I" | "O";

export type InaudMastListParams = {
  /** 조회 시작일 (YYYY-MM-DD) */
  fmDt: string;
  /** 조회 종료일 (YYYY-MM-DD) */
  toDt: string;
  ioCd: InaudIoCd;
  /** 거래처코드. 미입력 시 전체 거래처 조회 */
  coCd?: string;
};

/** `GET /inaud/mast/list` 응답 항목 */
export type InaudMastListItem = {
  chnlCd?: string;
  yrmon?: string;
  insrlNm?: string;
  /** 수불번호 — 상세 조회 키 */
  insrlNo: string;
  /** 입출고일자 */
  inaudDt?: string;
  ordTpCd?: string;
  rqstEmpeId?: string;
  /** 요청사원명 — 화면의 `작성자` */
  rqstEmpeNm?: string;
  ioCd?: string;
  creDt?: string;
  updDt?: string;
  areaCd?: string;
  areaNm?: string;
  coCd?: string;
  /** 거래처명 — 화면의 `거래처` */
  coNm?: string;
  clzFlg?: string;
  inaudClzDt?: string;
  /** 수불 비고 — 화면의 `입고비고` */
  inaudRmk?: string;
  inaudOrgNo?: string;
  lotNo?: string;
  nxtMonCd?: string;
};

/** `GET /inaud/dtl/list` 응답 항목 */
export type InaudDtlListItem = {
  chnlCd?: string;
  /** 화면 표시용 순번 */
  rn?: number;
  insrlNo?: string;
  /** 수불 상세 순번 — 수정/삭제 키 */
  insrlSeq?: number;
  inaudCd?: string;
  /** 수불유형명 */
  inaudNm?: string;
  locCd?: string;
  locNm?: string;
  /** 상세 수불일자 */
  inaudDt?: string;
  coNo?: string;
  coNm?: string;
  n1stItmGrpNm?: string;
  mtrlNmNm?: string;
  itmCd?: string;
  itmNm?: string;
  itmSzNm?: string;
  uomCd?: string;
  uomNm?: string;
  inaudQty?: number | string;
  inaudPrc?: number | string;
  inaudAmt?: number | string;
  itmWgt?: number | string;
  ordNo?: string;
  ordSeq?: number;
  clzFlg?: string;
  itmLocNm?: string;
  mdQty?: number | string;
  lotNo?: string;
  /** 입출고 상세 비고 — 화면의 `입고품목비고` */
  inaudRmk?: string;
};

/** `POST /inaud/dtl/insert` — 필수: 수불번호·수불유형·품목·수량·창고 */
export type InaudDtlInsertBody = {
  insrlNo: string;
  inaudCd: string;
  itmCd: string;
  inaudQty: number;
  locCd: string;
  inaudRmk?: string;
};

/** `PUT /inaud/dtl/update` — 상세 순번으로 대상을 지정한다 */
export type InaudDtlUpdateBody = InaudDtlInsertBody & {
  insrlSeq: number;
};

export type InaudDtlDeleteBody = {
  insrlNo: string;
  insrlSeq: number;
};

/**
 * `POST /inaud/mast/insert` — 필수: 입출고일자·입출고구분(I=입고, O=출고).
 * 수불번호는 서버가 발번한다.
 * (유진선 2026-08-18: 마스터도 디테일과 같이 행추가 방식으로 등록한다)
 */
export type InaudMastInsertBody = {
  inaudDt: string;
  ioCd: "I" | "O";
  coCd?: string | null;
  inaudRmk?: string | null;
  areaCd?: string | null;
  ordTpCd?: string | null;
  rqstEmpeId?: string | null;
};

/** `PUT /inaud/mast/update` — 수불번호로 대상을 지정한다 */
export type InaudMastUpdateBody = InaudMastInsertBody & {
  insrlNo: string;
};

export type InaudMastDeleteBody = {
  insrlNo: string;
};

/** `GET /inaud/tmp/history` — 가입고 내역 조회 기간 (일 단위) */
export type InaudTmpHistoryParams = {
  fmDt: string;
  toDt: string;
};

/**
 * `GET /inaud/tmp/history` — 가입고 내역 한 줄. 거래처(`coCd`)를 빼면 전체다.
 * [1600] 품목 가입고의 `가입고 내역` 팝업과 [1611] 가입고현황이 같이 쓴다.
 */
export type InaudTmpHistoryItem = {
  rn?: number;
  /** 가입고일자 */
  inaudDt?: string | null;
  /** 가입고번호 (표시용) */
  inaudTmpNm?: string | null;
  coCd?: string | null;
  coNm?: string | null;
  itmCd?: string | null;
  itmNm?: string | null;
  itmSzNm?: string | null;
  uomNm?: string | null;
  /** 발주수량 */
  purQty?: string | null;
  /** 가입고수량 */
  itmQty?: string | null;
  /** 잔량 */
  rmnItmQty?: string | null;
  /** 단가 · 금액 */
  impItmPrc?: string | null;
  impItmAmt?: string | null;
  /** 창고 */
  locNm?: string | null;
  /** 발주번호/순번 */
  purOrdNm?: string | null;
  itmRmk?: string | null;
  /** 삭제할 때 쓰는 키 */
  inaudTmpNo?: string | null;
  inaudTmpSeq?: string | null;
};
