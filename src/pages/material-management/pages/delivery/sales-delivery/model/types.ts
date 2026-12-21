/** 마스터 — 수주 목록. 문서 2026.08.21: 수정할 수 있는 것 없음, 조회만 */
export type OrdersListRow = {
  /** 수주번호(slRlseNo) — 상세 조회 키 */
  id: string;
  orderNumber: string;
  correspondentCd: string;
  correspondent: string;
  orderDate: string;
  deliveryDate: string;
};

/** 디테일 — 출고 대상 품목. 수정 가능: 출고수량, 비고 */
export type OrderInfoRow = {
  /** 그리드 키 — 수주번호 + 상세순번 */
  _localId: string;
  slRlseNo: string;
  slRlseSeq: number;
  turn: string;
  productNumber: string;
  productName: string;
  standard: string;
  unit: string;
  orderQuantity: number;
  remainingAmount: number;
  /** 이번에 내보낼 수량 — 사용자가 채운다 */
  deliveryQuantity: number;
  /** 수주 품목 단가 — 등록 본문에 그대로 실어 보낸다 */
  unitPrice: number;
  note: string;
};

/** 판매출고 내역 팝업 — 조회 전용, 삭제만 된다 */
export type SalesHistoryRow = {
  /** 그리드 키 — 수불번호 + 수불 상세 순번 */
  id: string;
  insrlNo: string;
  insrlSeq: string;
  /** 삭제 API 의 경로 값 — 판매등록번호 · 순번 */
  slOrdNo: string;
  slOrdSeq: string;
  turn: number;
  correspondentCd: string;
  correspondent: string;
  orderNumber: string;
  orderDate: string;
  deliveryDate: string;
  productNumber: string;
  productName: string;
  standard: string;
  unit: string;
  orderQuantity: number | null;
  deliveryQuantity: number | null;
  remainingQuantity: number | null;
  unitPrice: number | null;
  supplyPrice: number | null;
  surtax: number | null;
  total: number | null;
  salesNumber: string;
  note: string;
};
