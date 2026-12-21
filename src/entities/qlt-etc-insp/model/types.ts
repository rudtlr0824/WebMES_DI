/**
 * `GET /qlt/etc-insp/list` — 계획생산 작업검사(예전 기타작업검사) 목록. 기타지시 LOT 분할 건의
 * 검사 대상이다 (경식님 2026-10-27 배포). 판정을 비우면 전체
 */
export type QltEtcInspListParams = {
  fmDt: string;
  toDt: string;
  /** 판정 코드 — 비우면 보내지 않는다 */
  insp_flg?: string;
};

/** 목록 한 건 — LOT 분할번호 · 순번이 한 행의 키. 수량은 `"3.00"` 같은 Decimal 문자열 */
export type QltEtcInspListItem = {
  /** LOT 분할번호 (작업지시번호) */
  lotDivNo: string;
  lotDivSeq: string;
  itmCd: string | null;
  itmNm: string | null;
  itmSzNm: string | null;
  n1stItmGrpNm: string | null;
  inspDt: string | null;
  mtrlMakeDt: string | null;
  uomNm: string | null;
  /** LOT 분할수량 (작업지시수량) */
  lotDivQty: string | null;
  /** 생산 양품수량 (실적수량) */
  prodGdQty: string | null;
  gdQty: string | null;
  badQty: string | null;
  /** 공정(가압)검사 여부명 */
  prssInspFlg: string | null;
  /** 검사결과 코드 (Y/N/Z) */
  inspFlg: string | null;
  /** 검사결과 구분명 */
  gbn: string | null;
  lotNo: string | null;
  /** 검사 내용 */
  inspDesc: string | null;
  szCd: string | null;
  szCd2: string | null;
  szCd3: string | null;
  szCd4: string | null;
  szCd5: string | null;
  szVal: string | null;
  szVal2: string | null;
  szVal3: string | null;
  szVal4: string | null;
  szVal5: string | null;
};

/**
 * `PUT /qlt/etc-insp` — 품질검사 결과 수정. 화면에서 고치지 않는 원자재 제조일 · LOT 은 받은 값을
 * 그대로 돌려보낸다. 가압검사(목록은 이름, 여기는 코드) · 불량코드(목록에 없다)는 보내지 않는다
 * (경식님께 확인 중)
 */
export type QltEtcInspUpdateRequest = {
  lotDivNo: string;
  lotDivSeq: number;
  mtrlMakeDt: string | null;
  inspDt: string | null;
  /** 검사결과 코드 (Y/N/Z) */
  inspFlg: string | null;
  inspDesc: string | null;
  prssInspFlg?: string | null;
  badQty: number | null;
  gdQty: number | null;
  badCd?: string | null;
  lotNo: string | null;
};

export type QltEtcInspUpdateResponse = {
  rtnCd: string;
  rtnMsg: string;
  lotDivNo?: string | null;
  lotDivSeq?: number | null;
};
