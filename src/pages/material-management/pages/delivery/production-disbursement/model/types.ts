/** 조회단에서 고른 작업지시 — 상단·하단 조회의 기준이 된다 */
export type SelectedWorkOrder = {
  /** LOT 분할번호 — 상단 조회 키이자 등록 시 lotDivNo */
  lotDivNo: string;
  /** LOT 분할순번 — 하단 조회의 ordSeq */
  lotDivSeq: number;
  label: string;
};

/** 상단 — 생산불출 내역. 문서 2026.08.21: 품번·수량·비고만 수정 가능 */
export type DisbursementRow = {
  /** 그리드 키 — 미저장 행은 서버 순번이 없어 로컬 키를 쓴다 */
  _localId: string;
  isNew?: boolean;
  insrlNo: string;
  insrlSeq: string;
  turn: string;
  deliveryDate: string;
  warehouseCd: string;
  warehouse: string;
  productNumber: string;
  productName: string;
  standard: string;
  quantityIssued: number;
  note: string;
};

/**
 * 하단 — BOM 소요량 전개. 조회 전용이며 상단으로 행을 올리는 데만 쓴다.
 * 컬럼 구성은 시안 6547:67485 기준 — 품번·품명·규격·대분류·품목군·재고량·총소요량.
 */
export type RequirementRow = {
  itmCd: string;
  productNumber: string;
  productName: string;
  standard: string;
  /** 품목 대그룹명 */
  firstGroup: string;
  /** 품목군명 */
  materialName: string;
  /** 총소요량 — BOM 기준 필요수량 */
  requiredQuantity: number;
  /** 재고량 */
  stockQuantity: number;
};
