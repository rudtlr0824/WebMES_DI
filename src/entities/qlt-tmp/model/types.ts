/** `GET /qlt/tmp/list` — 수입검사 목록 조회 (세 값 모두 필수) */
export type QltTmpListParams = {
  /** 사업장 — 다른 화면과 같은 본사 `100` */
  areaCd: string;
  /** 가입고일자 시작 · 끝 (YYYY-MM-DD) */
  fmDt: string;
  toDt: string;
  /** 거래처코드 — 비우면 전체 */
  coCd?: string;
  /** 판정 코드 (L-1000) — 비우면 전체 */
  insp_flg?: string;
};

/** 검사결과 코드 — 응답 설명 `검사결과 코드(Y/N/M/Z)`. 이름은 `gbn` 에 온다 */
export type QltTmpInspFlg = "Y" | "N" | "M" | "Z";

/** 수입검사 목록 한 건 — 가입고 임시번호 · 순번이 한 행의 키다 */
export type QltTmpListItem = {
  /** 가입고 임시번호 */
  inaudTmpNo: string;
  /** 가입고 임시 순번 */
  inaudTmpSeq: string;
  chnlCd: string;
  coCd: string | null;
  coNm: string | null;
  /** 가입고일자 */
  inaudDt: string | null;
  purOrdNo: string | null;
  purOrdSeq: string | null;
  /** 발주번호 및 순번 */
  purOrdNm: string | null;
  itmCd: string | null;
  itmNm: string | null;
  itmSzNm: string | null;
  /** 품목 대그룹명 */
  n1stItmGrpNm: string | null;
  /** 품목군명 */
  mtrlNmNm: string | null;
  uomNm: string | null;
  /** 입고수량 */
  itmQty: string | null;
  /** 규격검사 여부명 */
  szInspFlg: string | null;
  /** 도막두께 여부명 */
  paintThck: string | null;
  /** 검사일자 */
  inspDt: string | null;
  /** 검사결과 구분명 */
  gbn: string | null;
  /** 품목 비고 */
  itmRmk: string | null;
  szCd: string | null;
  szCd2: string | null;
  szCd3: string | null;
  szCd4: string | null;
  szCd5: string | null;
  /** 규격실측값 1~5 */
  szVal: string | null;
  szVal2: string | null;
  szVal3: string | null;
  szVal4: string | null;
  szVal5: string | null;
  /** 원자재 제조일자 */
  mtrlMakeDt: string | null;
  /** 검사결과 코드 */
  inspFlg: QltTmpInspFlg | string | null;
  /** 출하지시번호 */
  slRlseNo: string | null;
  slCoCd: string | null;
  /** 출하거래처명 */
  slCoNm: string | null;
  lotNo: string | null;
  /** 불량수량 */
  badQty: string | null;
  /** 양품수량 */
  gdQty: string | null;
  /** 검사항목 코드 (Q-011) — 경식님 2026-10-30 추가 */
  inspCd: string | null;
  /** 검사항목명 */
  inspNm: string | null;
  /** 검사수량 — 서버가 조회할 때 양품수량 + 불량수량을 더해 준다 (경식님 2026-10-30) */
  inspQty: string | null;
};

/**
 * 불량유형 구분(`gbn`) — 불량 테이블(TB_BAD_LIST)을 검사 종류끼리 나눠 쓰는 값. 2026-10-26 배포부터
 * 목록 · 추가 · 수정 · 삭제 모두 필수다 — 빠지면 목록은 422, 예전 추가는 GBN NULL 오류였다.
 * 경식님 [Front] 수정사항 확인(26-10-28): 수입검사 `M` · 출하검사 `G`
 * (예전에는 Q-004 검사종류의 `A` 수입검사를 썼다 — `A` 로 저장된 줄은 이제 보이지 않는다).
 * 계획생산 작업검사(예전 기타작업검사)는 `E` — 노션 [영업관리 / 품질관리 신규메뉴 개발 확인건]
 * 10장 (우현님 2026-10-27)
 */
export const QLT_TMP_BAD_GBN = { import: "M", shipping: "G", planned: "E" } as const;

/** `GET /qlt/tmp/bad/list` — 검사번호 · 순번은 목록의 가입고 임시번호 · 순번이다 */
export type QltTmpBadListParams = {
  inspNo: string;
  inspSeq: string;
  gbn: string;
};

/** 수입검사 불량유형 한 건 — 불량코드는 시스템 분류코드 Q-002(불량유형) 값 */
export type QltTmpBadListItem = {
  chnlCd: string;
  badCd: string | null;
  /** 불량유형명 */
  badNm: string | null;
  /** 불량수량 */
  itmQty: string | null;
  /** 불량 비고 */
  itmBadRmk: string | null;
  /** 구분 (QLT_TMP_BAD_GBN — 수입검사 M · 출하검사 G · 계획생산 작업검사 E) */
  gbn: string | null;
};

/**
 * `PUT /qlt/tmp` — 수입검사 결과 한 건을 통째로 바꾼다. 보내지 않은(null) 칸은 지워진다
 * (2026-10-22 RI261009-0002 로 확인 — 비고만 보내면 제조일자 · 규격이 비었다).
 * 규격검사 여부 · 도막두께 여부는 코드(L-1000 · L-1001)로 보내고, 목록은 이름(OK · NG)을 준다.
 */
export type QltTmpUpdateRequest = {
  inaudTmpNo: string;
  inaudTmpSeq: number | string;
  mtrlMakeDt: string | null;
  szCd: string | null;
  szCd2: string | null;
  szCd3: string | null;
  szCd4: string | null;
  szCd5: string | null;
  szVal: number | null;
  szVal2: number | null;
  szVal3: number | null;
  szVal4: number | null;
  szVal5: number | null;
  szInspFlg: string | null;
  paintThck: string | null;
  inspDt: string | null;
  inspFlg: string | null;
  itmRmk: string | null;
  badQty: number | null;
  gdQty: number | null;
  /** 불량코드 — 목록이 주지 않아 화면에서는 늘 비운다 */
  badCd: string | null;
  /** 검사항목 코드 (Q-011) · 이름 — 경식님 2026-10-30 추가 */
  inspCd: string | null;
  inspNm: string | null;
};

/** 불량 유형 한 줄의 키 — `DELETE /qlt/tmp/bad/{검사번호}/{순번}/{불량코드}/{구분}` */
export type QltTmpBadKey = {
  inspNo: string;
  inspSeq: number | string;
  badCd: string;
  gbn: string;
};

/** `POST` · `PUT /qlt/tmp/bad` — 검사번호 · 순번 · 불량코드 · 구분이 키다 */
export type QltTmpBadWriteRequest = {
  inspNo: string;
  inspSeq: number | string;
  badCd: string;
  gbn: string;
  itmQty: number;
  itmBadRmk: string | null;
};

/** 쓰기 응답 — 실패도 HTTP 200 에 rtnCd `ERR` 와 서버 문구로 온다 */
export type QltTmpWriteResponse = {
  rtnCd: string;
  rtnMsg: string;
};
