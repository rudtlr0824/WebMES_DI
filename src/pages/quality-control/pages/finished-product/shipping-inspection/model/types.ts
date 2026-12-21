/** [1701] 출하검사 목록 한 줄 — `GET /qlt/sl-out-insp/list` 한 건 */
export type ShippingInspectionRow = {
  /** `수주번호-순번` — 표의 키 */
  id: string;
  slRlseNo: string;
  slRlseSeq: number;
  /** 주문번호 — 수주번호 */
  orderNumber: string;
  client: string;
  itemNumber: string;
  itemName: string;
  spec: string;
  inspectionDate: string;
  unit: string;
  /** 주문수량 — 수주수량 (`slItmQty`) */
  orderQty: number | null;
  /** 양품 · 불량수량 — 목록 응답에 아직 없다 (경식님 확인 중) */
  goodQty: number | null;
  defectiveQty: number | null;
  /** 검사결과 코드 — Y 합격 · N 불합격 · 빈 값 시험중 */
  inspFlg: string;
  /** 판정 — 서버 이름 그대로 (합격 / 불합격 / 시험중) */
  verdict: string;
  /** 비고 — 품목 비고 (`slItmRmk`), 품질검사 저장 때 그대로 돌려보낸다 */
  remark: string;
};
