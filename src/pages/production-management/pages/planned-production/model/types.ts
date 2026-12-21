/** 작업지시 한 줄 — 저장된 행의 키는 `작업지시번호::순번`, 새 행은 `new::N` */
export type PlannedOrderRow = {
  _localId: string;
  isNew: boolean;
  /** 작업지시번호 · 순번 — 새 행은 저장할 때 서버가 매긴다 */
  lotDivNo: string;
  lotDivSeq: number | null;
  /** 지시일자 YYYY-MM-DD */
  prodPlnDt: string;
  itmCd: string;
  itmNm: string;
  itmSzNm: string;
  lotDivQty: number | null;
  uomNm: string;
  /** 담당자 ID — 이름은 사용자 목록에서 찾는다 */
  wrkManCd: string;
  mmRmk: string;
};
