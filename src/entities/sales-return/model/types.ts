/**
 * 영업 반품 (`/inaud/sal/return/*`, 2026-10-21 배포) — 노션 [영업관리 신규메뉴 개발 확인건]
 * 4~6. 수량 · 금액은 Decimal 문자열로 온다 (예: "1.00000", "10000.000").
 * 목록 API 는 `rtnCd` · `data` 없이 배열 그대로 온다. chnlCd 는 서버가 로그인 정보로 채운다.
 */

/** 반품 상태 — R 승인대기 · A 승인완료 · C 신청취소 */
export type SalesReturnStatus = "R" | "A" | "C";

/** 반품 상세 한 줄 (반품번호 + 반품순번) — 반품현황 · 반품등록 내역 · 승인관리 공통 */
export type SalesReturnItem = {
  rn: number;
  rtnNo: string;
  rtnSeq: number;
  /** 반품일자 YYYY-MM-DD */
  rtnDt: string | null;
  areaCd: string | null;
  coNo: string | null;
  coNm: string | null;
  rtnUsrId: string | null;
  mastRtnRmk: string | null;
  /** 원출고번호 · 순번 */
  orgInsrlNo: string | null;
  orgInsrlSeq: number | string | null;
  orgInaudDt: string | null;
  orgOutQty: string | null;
  orgLocCd: string | null;
  slRlseNo: string | null;
  slRlseSeq: number | string | null;
  itmCd: string | null;
  itmNm: string | null;
  itmSzNm: string | null;
  rtnQty: string | null;
  rtnPrc: string | null;
  rtnSupplyAmt: string | null;
  rtnTaxAmt: string | null;
  rtnAmt: string | null;
  rtnRsnCd: string | null;
  rtnRsn: string | null;
  rtnRmk: string | null;
  rtnSt: SalesReturnStatus | string | null;
  rtnStNm: string | null;
  /** 입고창고 코드 (시스템 코드 L-100) */
  rtnLocCd: string | null;
  /** 입고번호 — 승인되면 생긴다 */
  rtnInaudNo: string | null;
  rtnInaudSeq: number | string | null;
  aprvUsrId: string | null;
  /** 승인일시 "YYYY-MM-DD HH:mm:ss" */
  aprvDt: string | null;
};

/** `GET /inaud/sal/return/status/list` — 반품일자 기간 (필수), 상태를 비우면 R · A · C 전체 */
export type SalesReturnStatusListParams = {
  fmDt: string;
  toDt: string;
  coNo?: string;
  areaCd?: string;
  rtnSt?: SalesReturnStatus;
};

/** `GET /inaud/sal/return/approval/list` — 반품일자 기간 (필수), 상태를 비우면 R · A, `*` 는 전체 */
export type SalesReturnApprovalListParams = {
  fmDt: string;
  toDt: string;
  coNo?: string;
  areaCd?: string;
  rtnSt?: SalesReturnStatus | "*";
};

/** 승인관리 한 줄 — 반품 상세에 승인 · 승인해제 가능 여부(Y/N)가 붙는다 (서버 최종 검증) */
export type SalesReturnApprovalItem = SalesReturnItem & {
  orgLotNo: string | null;
  aprvPossFlg: string | null;
  undoPossFlg: string | null;
  /** 승인 때 생긴 입고(RBS)의 일자 */
  rtnInaudDt: string | null;
};

/** 입고승인 · 승인해제 응답 — 성공이면 rtnCd `OK`, 상태는 승인 A · 해제 R */
export type SalesReturnApprovalResult = {
  rtnCd: string;
  rtnMsg: string | null;
  rtnNo: string;
  rtnSeq: string;
  rtnSt: string;
};

/** `GET /inaud/sal/return/igs/list` — 출고일자 기간 (필수) */
export type SalesReturnIgsListParams = {
  fmDt: string;
  toDt: string;
  coNo?: string;
  areaCd?: string;
};

/** 반품할 수 있는 판매출고 한 줄 (출고번호 + 출고순번) — [1606] 위 `출고 목록` */
export type SalesReturnIgsItem = {
  rn: number;
  insrlNo: string;
  insrlSeq: number;
  /** 출고일자 */
  inaudDt: string | null;
  areaCd: string | null;
  coNo: string | null;
  coNm: string | null;
  slRlseNo: string | null;
  slRlseSeq: number | string | null;
  itmCd: string | null;
  itmNm: string | null;
  itmSzNm: string | null;
  outQty: string | null;
  outPrc: string | null;
  outAmt: string | null;
  outLocCd: string | null;
  lotNo: string | null;
  /** 기반품수량 — 지금까지 신청한 반품 (취소 제외) */
  rtnQty: string | null;
  waitQty: string | null;
  aprvQty: string | null;
  /** 반품가능수량 */
  rtnAvailQty: string | null;
};

/** `GET /inaud/sal/return/reg/list` — 고른 출고 한 줄의 반품 (날짜 · 상태 없이 R · A · C 전체) */
export type SalesReturnRegListParams = {
  orgInsrlNo: string;
  orgInsrlSeq: number;
};

/** 반품 등록 · 수정 공통 값 — 단가 · 부가세 null 은 서버 기본값(원출고단가 · 0) */
export type SalesReturnLineInput = {
  rtnQty: number;
  rtnPrc: number | null;
  rtnTaxAmt: number | null;
  rtnRsnCd: string | null;
  rtnRsn: string | null;
  rtnLocCd: string | null;
  rtnRmk: string | null;
};

/** `POST /inaud/sal/return` — 반품번호는 서버가 매긴다 */
export type SalesReturnInsertRequest = {
  rtnDt: string;
  areaCd: string;
  coNo: string;
  rtnUsrId: string | null;
  rtnRmk: string | null;
  details: (SalesReturnLineInput & { orgInsrlNo: string; orgInsrlSeq: number })[];
};

/**
 * `PUT /inaud/sal/return/{rtnNo}/{rtnSeq}` — 승인대기(R)만.
 * 단가 · 부가세 null 은 기존값 유지, 글자 칸 null 은 유지 · 빈 문자열은 지우기
 */
export type SalesReturnUpdateRequest = SalesReturnLineInput;
