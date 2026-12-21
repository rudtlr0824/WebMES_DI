/** [1702] 계획생산 작업검사 목록 한 줄 — `GET /qlt/etc-insp/list` 한 건 */
export interface WorkOrderRow {
  /** `LOT 분할번호-순번` — 표의 키 */
  id: string;
  lotDivNo: string;
  lotDivSeq: number;
  workOrderNumber: string; // 작업지시번호 (LOT 분할번호)
  itemNumber: string; // 품번
  itemName: string; // 품명
  spec: string; // 규격
  unit: string; // 단위
  workOrderQty: number | null; // 작업지시수량 (LOT 분할수량)
  actualQty: number | null; // 실적수량 (생산 양품수량)
  goodQty: number | null; // 양품수량
  defectiveQty: number | null; // 불량수량
  inspectionDate: string; // 검사일자
  /** 검사결과 코드 — Y 적합 · N 부적합 · Z/빈 값 시험대기 */
  inspFlg: string;
  judgment: string; // 판정 이름
  remark: string; // 비고 (검사 내용)
  /** 저장 때 그대로 돌려보내는 값 — 화면에서 고치지 않는다 */
  mtrlMakeDt: string | null;
  lotNo: string | null;
}
