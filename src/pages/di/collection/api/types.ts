/**
 * 수금관리 API (`/di/collections/bil/*`, 2026-10-21 배포) — 노션 [영업관리 신규메뉴 개발 확인건]
 * 2. 수금관리. 금액 · 할인율은 Decimal 문자열로 온다 (예: "100000.000").
 * chnlCd 는 서버가 로그인 정보로 채우므로 보내지 않는다.
 */

/** 수금 등록 · 수정 · 삭제의 영업지역 — [1302] 수주등록과 같은 100(본사, A-001) */
export const COLLECTION_AREA_CD = "DI";

/** `GET /di/collections/bil/mst/list` — 수주일자 기간, 거래처는 선택 */
export type CltBilMstListParams = {
  fmDt: string;
  toDt: string;
  coNo?: string;
};

/** 수금할 수주 한 건 */
export type CltBilMstItem = {
  rn: number;
  slRlseNo: string | null;
  slRlseDt: string | null;
  coNo: string | null;
  coNm: string | null;
  supplyAmt: string | null;
  taxAmt: string | null;
  /** 수주 총금액 (공급가 + 부가세) */
  slAmt: string | null;
  /** 기수금액 — 누적 실제 수금 */
  cltAmt: string | null;
  /** 누적 할인 */
  cltDcAmt: string;
  /** 누적 채권 감소액 = 실제 수금 + 할인 */
  settleAmt: string | null;
  /** 미수잔액 = 수주금액 − 실제 수금 − 할인 */
  rmnAmt: string | null;
  /** 수금상태 — 미수 · 부분수금 · 수금완료 · 초과수금 · 금액없음 (서버 값 그대로) */
  cltSt: string | null;
};

/** `GET /di/collections/bil/list` — 수금일자 기간 */
export type CltBilListParams = {
  fmDt: string;
  toDt: string;
  coNo?: string;
  cltBilNo?: string;
  areaCd?: string;
};

/** 수금번호 한 건 */
export type CltBilListItem = {
  version: number;
  rn: number;
  cltBilNo: string | null;
  cltBilDt: string | null;
  areaCd: string | null;
  coNo: string | null;
  coNm: string | null;
  cltCd: string | null;
  cltBilCd: string | null;
  cltDcRt: string | null;
  cltDcAmt: string;
  lossFlg: string | null;
  settleAmt: string | null;
  dtlDcAmt: string;
  bankAcctCd: string | null;
  bankAcctNm: string | null;
  cltUsrNm: string | null;
  /** 실제 수금액 합계 */
  cltAmt: string | null;
  dtlCnt: number | null;
  dtlCltAmt: string | null;
  bilRmk: string | null;
};

/** `GET /di/collections/bil/detail/{cltBilNo}` 의 수주별 줄 */
export type CltBilDetailItem = {
  rn: number | null;
  cltBilSeq: string | null;
  slRlseNo: string | null;
  slRlseDt: string | null;
  supplyAmt: string | null;
  taxAmt: string | null;
  slAmt: string | null;
  /** 이 수금에 넣은 실제 수금액 */
  cltAmt: string | null;
  /** 이 수금의 할인액 */
  cltDcAmt: string;
  settleAmt: string | null;
  cltRmk: string | null;
  /** 이 수금을 포함한 누적 실제 수금 · 할인 */
  totalCltAmt: string | null;
  totalDcAmt: string;
  totalSettleAmt: string | null;
  /** 이 수금을 뺀 누적 실제 수금 · 할인 */
  otherCltAmt: string | null;
  otherDcAmt: string;
  /** 현재 미수잔액 */
  rmnAmt: string | null;
  /** 수금액 + 할인액으로 정리할 수 있는 최대 금액 = 수주금액 − 다른 수금 − 다른 할인 */
  maxEditAmt: string | null;
};

export type CltBilDetail = {
  version: number;
  cltBilNo: string;
  cltBilDt: string | null;
  areaCd: string | null;
  coNo: string | null;
  coNm: string | null;
  cltCd: string | null;
  cltBilCd: string | null;
  bankAcctCd: string | null;
  bankAcctNm: string | null;
  cltUsrNm: string | null;
  cltDcRt: string | null;
  lossFlg: string | null;
  mstCltAmt: string | null;
  mstCltDcAmt: string;
  mstSettleAmt: string | null;
  bilRmk: string | null;
  details: CltBilDetailItem[];
};

/** 등록 · 수정 공통 디테일 — 할인액은 보내지 않는다 (DB 가 할인율로 계산) */
export type CltBilSaveDetail = {
  slRlseNo: string;
  cltAmt: number;
  cltRmk: string | null;
};

type CltBilSaveBase = {
  areaCd: string;
  cltBilDt: string;
  /** 수금방법 코드 */
  cltCd: string | null;
  /** 입금정보 코드 (수금방법과 다른 항목) */
  cltBilCd: string | null;
  /** 할인율 0~100, 소수 셋째 자리까지 */
  cltDcRt: string;
  lossFlg: "Y" | "N";
  bankAcctCd: string | null;
  /** 계좌정보 — 입금정보 옆 입력값 */
  bankAcctNm: string | null;
  cltUsrNm: string | null;
  bilRmk: string | null;
  details: CltBilSaveDetail[];
};

export type CltBilInsertRequest = CltBilSaveBase & {
  /** 거래처코드 */
  cltCoCd: string;
};

/**
 * 수정 — details 는 최종 전체 목록 (빠진 수주는 DB 에서 지운다).
 * null 은 기존값 유지, 빈 문자열은 비우기, 할인율 0 은 0% 다.
 */
export type CltBilUpdateRequest = CltBilSaveBase & {
  version: number;
  cltBilNo: string;
};

export type CltBilDeleteRequest = {
  version: number;
  areaCd: string;
  cltBilNo: string;
};

export type CltBilSaveResponse = {
  rtnCd: string;
  cltBilNo: string;
  cltAmt: string;
  cltDcAmt: string;
  dtlCnt: number;
};

/* ---------- [1305] 수금현황 — 월별 채권관리 (`/di/collections/status/*`, 노션 3. 수금현황 최종) ---------- */

/**
 * 조회조건 — 단일 조회년월 `ym` (YYYY-MM), 거래처 · 영업지역은 비우면 전체.
 * 기간(fmDt · toDt)은 쓰지 않는다
 */
export type CltStatusParams = {
  ym: string;
  coNo?: string;
  areaCd?: string;
};

/** `GET /di/collections/status/summary` — items 없이 객체 하나 */
export type CltStatusSummary = {
  /** 전월말 채권잔액 합계 */
  totalPrevRmnAmt: string | null;
  /** 당월 판매출고매출 (부가세 포함) */
  totalSaleAmt: string | null;
  /** 당월 실제 수금액 */
  totalCltAmt: string | null;
  /** 당월 수금할인액 */
  totalDcAmt: string | null;
  /** 당월말 채권잔액 */
  totalRmnAmt: string | null;
  /** 집계 거래처 수 */
  coCnt: number | null;
};

/** `GET /di/collections/status/co/month/list` — 거래처 한 줄 */
export type CltStatusCoMonthItem = {
  rn: number;
  coNo: string | null;
  coNm: string | null;
  prevRmnAmt: string | null;
  curSaleAmt: string | null;
  curCltAmt: string | null;
  curDcAmt: string | null;
  rmnAmt: string | null;
};

/**
 * `GET /di/collections/status/list` — 수주 한 줄. slAmt(최초 수주금액) · totalSaleAmt(누적 출고매출) ·
 * curSaleAmt(당월 출고매출)는 서로 다른 값이다
 */
export type CltStatusOrderItem = {
  rn: number;
  slRlseNo: string | null;
  slRlseDt: string | null;
  areaCd: string | null;
  coNo: string | null;
  coNm: string | null;
  slUsrId: string | null;
  supplyAmt: string | null;
  taxAmt: string | null;
  slAmt: string | null;
  prevRmnAmt: string | null;
  prevSaleAmt: string | null;
  curSaleAmt: string | null;
  totalSaleAmt: string | null;
  prevCltAmt: string | null;
  prevDcAmt: string | null;
  curCltAmt: string | null;
  curDcAmt: string | null;
  cltAmt: string | null;
  cltDcAmt: string | null;
  settleAmt: string | null;
  rmnAmt: string | null;
  lastCltDt: string | null;
  cltCnt: number | null;
  /** N 미수 · P 부분수금 · C 완납 · O 초과수금 · Z 금액없음 */
  cltSt: string | null;
  cltStNm: string | null;
  slRmk: string | null;
};

/**
 * `GET /di/collections/status/history/{slRlseNo}` — 수금번호 한 줄. 금액은 고른 수주에 적용된 값
 * (cltAmt · cltDcAmt · settleAmt) 을 쓴다 — mst* 는 수금번호 전체 금액이다
 */
export type CltStatusHistoryItem = {
  rn: number;
  slRlseNo: string | null;
  slRlseDt: string | null;
  cltBilNo: string | null;
  areaCd: string | null;
  cltBilDt: string | null;
  coNo: string | null;
  coNm: string | null;
  /** 수금방법 코드 (S-034) */
  cltCd: string | null;
  /** 입금정보 코드 (S-035) */
  cltBilCd: string | null;
  bankAcctCd: string | null;
  bankAcctNm: string | null;
  cltUsrNm: string | null;
  mstCltAmt: string | null;
  cltDcRt: string | null;
  mstCltDcAmt: string | null;
  mstSettleAmt: string | null;
  lossFlg: string | null;
  cltBilSeq: number | null;
  cltAmt: string | null;
  cltDcAmt: string | null;
  settleAmt: string | null;
  cltRmk: string | null;
  bilRmk: string | null;
};
