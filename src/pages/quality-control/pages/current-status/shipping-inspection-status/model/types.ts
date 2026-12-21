/** 판정 — `inspFlg` 코드. 코드가 없으면 아직 검사 전(검사대기) */
export type InspectionVerdict = "Y" | "N" | "WAIT" | "OTHER";

/**
 * [1704] 출하검사 현황 한 줄 — `GET /qlt/sl-out-insp/list` 한 건 ([1701] 출하검사와 같은 목록,
 * 경식님 2026-10-23 노션 답변). 구버전 시안 3411:31850 에서 5 컬럼을 뺀 10 컬럼
 */
export type ShippingInspectionStatusRow = {
  /** 수주번호-순번 — 행 키 */
  id: string;
  salesOrderNo: string; // 수주번호
  client: string; // 거래처
  itemCode: string; // 품번
  itemName: string; // 품명
  spec: string; // 규격
  inspectionDate: string; // 검사일자
  unit: string; // 단위
  orderQty: number | null; // 수주수량
  /** 양품수량 — 목록 응답에 아직 없다 (경식님 확인 중) */
  goodQty: number | null;
  verdict: InspectionVerdict;
  verdictText: string; // 판정 이름 (`gbn`)
};
