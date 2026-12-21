/* ---------- 출하검사(출하 상세) — [1701] 출하검사 · [1704] 출하검사 현황 ---------- */

/**
 * `GET /qlt/sl-out-insp/list` — 조회기간은 `slRlseDt`(수주일자) 기준.
 * 경식님 2026-10-23 노션 답변: [1701] 조회는 이 목록, 품질검사는 `PUT /qlt/sl-out-insp`,
 * [1704] 출하검사 현황도 이 목록 (예전 작업지시 단위 `GET /qlt/out-insp/list` 는 쓰지 않는다)
 */
export type QltSlOutInspListParams = {
  fmDt: string;
  toDt: string;
};

/** 출하검사 목록 한 건 — 수주번호(`slRlseNo`) · 순번(`slRlseSeq`)이 한 행의 키다 */
export type QltSlOutInspListItem = {
  /** 수주일자 (응답 설명은 출하일자) */
  slRlseDt: string | null;
  /** 수주번호 (예: `S261007-0031`) */
  slRlseNo: string | null;
  slRlseSeq: number | null;
  rlseCmdNo: string | null;
  slCoCd: string | null;
  coNm: string | null;
  /** 품번 */
  slItmCd: string | null;
  itmNm: string | null;
  itmSzNm: string | null;
  uomCd: string | null;
  uomNm: string | null;
  /** 수주수량 — `"100.00"` 같은 Decimal 문자열 */
  slItmQty: string | null;
  /** 불량수량 — Decimal 문자열. 백엔드가 나중에 넣었다 (검수3 #25 `BAD_QTY API추가해야함`) */
  badQty: string | null;
  inspNo: string | null;
  mtrlMakeDt: string | null;
  mtrlExpDy: number | null;
  lotNo: string | null;
  inspDt: string | null;
  /** 검사결과 코드 — Y 합격 · N 불합격 · 없으면 시험중 */
  inspFlg: string | null;
  /** 검사결과명 (합격 / 불합격 / 시험중) */
  gbn: string | null;
  okFlg: string | null;
  /** 품목 비고 */
  slItmRmk: string | null;
};

/** `PUT /qlt/sl-out-insp` — 출하검사 품질검사 결과 수정 */
export type QltSlOutInspUpdateRequest = {
  slRlseNo: string;
  slRlseSeq: number;
  inspDt: string | null;
  /** Y 합격 · N 불합격 */
  inspFlg: string | null;
  inspQty: number | null;
  /** 품목 비고 — 목록의 `slItmRmk` */
  itmRmk: string | null;
};

export type QltSlOutInspUpdateResponse = {
  rtnCd: string;
  rtnMsg: string;
  slRlseNo?: string | null;
  slRlseSeq?: number | null;
};
