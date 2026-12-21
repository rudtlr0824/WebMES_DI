export type RequestParams = Partial<{
  fmDt: string;
  toDt: string;
  barcdVal: string;
}>;

export type QltJajuDtlParams = Partial<{
  itmCd: string;
  inspSelfClssCd: string;
  inspSelfDt: string;
  inspTpCd: string;
}>;

export type QltJaju = {
  routNm: string;
  itmGrpNm: string;
  itmCd: string;
  itmNm: string;
  itmSzNm: string;
  aFlg: string;
  bFlg: string;
  cFlg: string;
  zFlg: string;
  inspUsrId: string;
  inspUsrNm: string;
  inspDt: string;
  inspStsNm: string;
  inspStsA: string;
  inspStsB: string;
  inspStsC: string;
  inspStsZ: string;
  gbn: string;
  chnlCd: string;
  custItmCd: string;
  inspWrkCd: string;
};

/**
 * `PUT /qlt/jaju` — 부분 수정이 아니다: 빠진 측정값은 NULL, okFlg 는 "", cfmFlg 는 "N" 이 된다
 * (경식님 2026-10-23 명세 6.6). 늘 다섯 칸씩 모두 보낸다.
 * inspDt 는 고칠 실적을 찾는 날짜, inspSelfDt 는 저장할 검사일자 (6.7)
 */
export type PutQltJajuBody = {
  itmCd: string;
  inspSeq: number;
  gbn: string;
  inspDt: string;
  /** 정량적 측정값 — 정성적 항목은 null */
  inspSelfVal: number | string | null;
  inspSelfVal2: number | string | null;
  inspSelfVal3: number | string | null;
  inspSelfVal4: number | string | null;
  inspSelfVal5: number | string | null;
  okFlg: string;
  okFlg2: string;
  okFlg3: string;
  okFlg4: string;
  okFlg5: string;
  cfmFlg: string;
  cfmFlg2: string;
  cfmFlg3: string;
  cfmFlg4: string;
  cfmFlg5: string;
  inspSelfDt: string;
  custItmCd: string;
};

/**
 * `POST /qlt/jaju` — 검사실적 기본 행을 만든다 (측정값은 PUT). 재공품 · 고객품목 · 검사구분 ·
 * 일자에 맞는 검사항목을 한 번에 만들므로 고객품목 그룹마다 한 번만 부른다 (명세 5 · 7.3)
 */
export type PostQltJajuBody = {
  /** 상단 생산실적의 재공품코드(routItmCd) */
  itmCd: string;
  /** A / B / C / Z, "ALL" 은 A · B · C (Z 제외) */
  gbn: string;
  /** 검사일자 */
  inspDt: string;
  /** 하단 검사항목의 고객품목코드 — 상단 값으로 덮어쓰지 않는다 */
  custItmCd: string;
};

export type QltJajuDtl = {
  itmCd: string;
  itmNm: string;
  itmGrpNm: string;
  itmSzNm: string | null;
  inspItmImg: string | null;
  inspN1stClssNm: string;
  inspN2ndClssNm: string;
  inspN3rdClssNm: string;
  inspN4thClssNm: string | null;
  inspTpCd: string | null;
  inspTpNm: string;
  inspNoSgnCd: string | null;
  inspChrTrueVal: string | null;
  inspNoTolVal: string;
  inspMaxVal: string;
  inspMinVal: string;
  inspSelfVal: string | null;
  inspSelfVal2: string | null;
  inspSelfVal3: string | null;
  inspSelfVal4: string | null;
  inspSelfVal5: string | null;
  okFlg: string | null;
  okFlg2: string | null;
  okFlg3: string | null;
  okFlg4: string | null;
  okFlg5: string | null;
  cfmFlg: string | null;
  cfmFlg2: string | null;
  cfmFlg3: string | null;
  cfmFlg4: string | null;
  cfmFlg5: string | null;
  inspSelfClssCd: string | null;
  inspSeq: string;
  custItmCd: string;
  inspOrdSeq: number;
  itmPlsteFile: string | null;
  itmStdFile: string | null;
  inspSelfDt: string | null;
  /** 검사실적 행이 있는가 — N 이면 POST 부터 (Y 가 합격이라는 뜻은 아니다) */
  inspHisFlg?: string | null;
};

/** `GET /qlt/jaju/work/list` — 작업시작일자 기간 (필수), 작업지시번호 · 공정코드로 거른다 */
export type QltJajuWorkParams = {
  fmDt: string;
  toDt: string;
  /** 바코드 — 작업지시번호(PROD_ORD_NO) 포함 검색 */
  barcdVal?: string;
  routCd?: string;
};

/** [1706] 상단 생산실적 · 재공품 한 줄 (경식님 2026-10-23 명세 3.4) */
export type QltJajuWorkItem = {
  rn: number;
  chnlCd: string;
  /** 작업지시번호 · 순번 */
  prodOrdNo: string;
  prodOrdSeq: number;
  /** 생산실적 식별번호 */
  procLotNo: string | null;
  /** 재공품코드 — 하단 검사항목 조회 · 저장의 itmCd */
  routItmCd: string;
  routCd: string | null;
  routNm: string | null;
  routSeq: string | null;
  /** 원품번 */
  itmCd: string | null;
  itmNm: string | null;
  itmSzNm: string | null;
  custItmCd: string | null;
  /** 작업시작 · 종료일시 */
  makeDt: string | null;
  makeEndDt: string | null;
  makeUsrId: string | null;
  makeUsrNm: string | null;
  locCd: string | null;
  locNm: string | null;
  /** 생산수량 */
  itmQty: number | string | null;
  eqNo: string | null;
  eqNm: string | null;
  clzFlg: string | null;
  inspStsA: string | null;
  inspStsB: string | null;
  inspStsC: string | null;
  inspStsZ: string | null;
  /** 검사 진행상태 표시명 — 서버 계산값 그대로 보인다 */
  inspStsNm: string | null;
  nextGbn: string | null;
  nextGbnNm: string | null;
};

/** 저장 응답 — 200 이어도 rtnCd 가 NG 일 수 있다 (명세 8) */
export type QltJajuWriteResult = {
  rtnCd: string;
  rtnMsg: string;
  rowCount?: number;
};

/** `GET /qlt/jaju-card-chart` · `/qlt/jaju-bar-chart` — 조회기간 (둘 다 필수) */
export type QltJajuChartParams = {
  fmDt: string;
  toDt: string;
};

/** 자주검사현황 카드 · 도넛 — 기간 안의 건수와 검사완료율(%, Decimal 문자열) */
export type QltJajuCardChart = {
  /** 전체검사 */
  ttlCnt: number;
  /** 검사완료 */
  cmplCnt: number;
  /** 진행중 */
  ingCnt: number;
  /** 미검사 */
  uninspCnt: number;
  /** 불합격 */
  ngCnt: number;
  /** 정상 · 합격 */
  okCnt: number;
  okRate: string;
};

/** 자주검사현황 월별 막대 한 달 */
export type QltJajuBarChartItem = {
  /** 검사년월 YYYY-MM */
  inspYm: string;
  ttlCnt: number;
  okCnt: number;
  ngCnt: number;
  ingCnt: number;
  uninspCnt: number;
};
