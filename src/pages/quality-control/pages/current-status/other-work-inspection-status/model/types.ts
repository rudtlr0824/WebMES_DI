/** [1705] 계획생산 작업검사 현황 한 줄 — `GET /qlt/etc-insp/list` 한 건 ([1702] 과 같은 목록) */
export interface InspectionResultRow {
  /** `LOT 분할번호-순번` — 행 키 */
  id: string;
  workOrderNo: string; // 작업지시번호 (LOT 분할번호)
  itemCode: string;
  itemName: string;
  spec: string;
  unit: string;
  workOrderQty: number | null; // 작업지시수량 (LOT 분할수량)
  actualQty: number | null; // 실적수량 (생산 양품수량)
  goodQty: number | null;
  defectiveQty: number | null;
  judgment: string;
  remark: string; // 검사비고 (검사 내용)
  judgmentColor: string | null;
}
