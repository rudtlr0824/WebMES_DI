import type { QltTmpListItem } from "@/entities/qlt-tmp";

/**
 * 판정 — `inspFlg` 코드. 경식님 2026-10-23 (노션 [Back] 10-21 #3):
 * Y 적합 · N 부적합 · M 무검사품 · Z 또는 비어 있음 = 시험대기(WAIT)
 */
export type InspectionVerdict = "Y" | "N" | "M" | "WAIT" | "OTHER";

/** 자재수입검사 목록 한 줄 — `GET /qlt/tmp/list` 한 건을 화면 값으로 옮긴 것 */
export type MaterialInspectionRow = {
  /** 가입고 임시번호-순번 — 행 키 */
  id: string;
  receiptDate: string; // 가입고일자
  orderNo: string; // 발주번호
  sequence: string; // 순번 (발주 상세 순번)
  itemCode: string; // 품번
  itemName: string; // 품명
  specification: string; // 규격
  unit: string; // 단위
  quantity: number | null; // 수량 (입고수량)
  goodQuantity: number | null; // 양품수량
  defectQuantity: number | null; // 불량수량
  verdict: InspectionVerdict; // 판정 코드
  verdictText: string; // 판정 이름 (`gbn`)
  decisionDate: string; // 판정일자 (검사일자)
  remarks: string; // 검사비고 (품목 비고)
  customerCode: string; // 거래처 — 조회단 `거래처` 로 거른다
  customerName: string;
  /** 아래 수입검사 · 불량 유형이 쓰는 원래 응답 */
  source: QltTmpListItem;
};
