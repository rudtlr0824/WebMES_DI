/**
 * 판정 — `inspFlg` 코드. 경식님 2026-10-23 (노션 [Back] 10-21 #3):
 * Y 적합 · N 부적합 · M 무검사품 · Z 또는 비어 있음 = 시험대기(WAIT)
 */
export type InspectionVerdict = "Y" | "N" | "M" | "WAIT" | "OTHER";

/** 수입검사 현황 한 줄 — `GET /qlt/tmp/list` 한 건을 화면 값으로 옮긴 것 */
export type ImportInspectionRow = {
  /** 가입고 임시번호-순번 — 행 키 */
  id: string;

  inaudDate: string; // 가입고일자
  orderNumber: string; // 발주번호
  orderSeq: string; // 발주순번
  inaudNumber: string; // 가입고번호
  inaudSeq: string; // 가입고순번
  itemCode: string; // 품번
  itemName: string; // 품명
  spec: string; // 규격
  unit: string; // 단위

  qty: number | null; // 수량 (입고수량)
  goodQty: number | null; // 양품수량
  defectiveQty: number | null; // 불량수량

  verdict: InspectionVerdict; // 판정 코드
  verdictText: string; // 판정 이름 (`gbn`)
  verdictDate: string; // 판정일자 (검사일자)

  remark: string; // 검사비고
};
