export type CustomerListRow = {
  /** 수불번호(insrlNo) — 상세 목록 조회 키. 저장 전 새 행은 로컬 키 */
  id: string;
  /** 아직 저장되지 않은 행 */
  isNew?: boolean;
  deliveryDate: string;
  shipmentNumber: string;
  /** 거래처코드(coCd) — 셀에 저장되는 값 */
  correspondentCd: string;
  correspondent: string;
  author: string;
  deliveryRemarks: string;
};

export type ItemManagementRow = {
  /** 그리드 키 — 미저장 행은 서버 순번이 없어 로컬 키를 쓴다 */
  _localId: string;
  /** 아직 저장되지 않은 행 */
  isNew?: boolean;
  /** 수불 상세 순번(insrlSeq) — 수정/삭제 대상 지정에 쓴다 */
  insrlSeq: number;
  turn: string;
  deliveryDate: string;
  /** 수불유형코드(inaudCd) — 셀에 저장되는 값 */
  acceptenceCd: string;
  /** 서버가 준 수불유형명 — 코드 목록에 없는 과거 코드의 표기용 */
  acceptenceType: string;
  /** 창고코드(locCd) — 셀에 저장되는 값 */
  warehouseCd: string;
  /** 서버가 준 창고위치명 */
  warehouse: string;
  productNumber: string;
  productName: string;
  standard: string;
  unit: string;
  quantity: number;
  shipmentItemNote: string;
};
