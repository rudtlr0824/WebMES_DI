/** [1615] 자재청구 현황 한 줄 — 청구상세 × 불출 회차 */
export type RequestStatusRow = {
  id: string;
  requestDate: string;
  requestNo: string;
  requestSeq: number | null;
  /** 불출 전이면 빈칸 */
  issueNo: string;
  issueSeq: number | null;
  category: string;
  itemCode: string;
  itemName: string;
  spec: string;
  requestQty: number | null;
  issueQty: number | null;
  remainQty: number | null;
  reason: string;
  department: string;
  requester: string;
  remark: string;
};
