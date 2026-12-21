/** 청구서 목록 한 줄 — 키는 청구번호 */
export type IssueRequestRow = {
  id: string;
  turn: string;
  requestDate: string;
  requestNo: string;
  department: string;
  requester: string;
  itemCount: number | null;
  issuedItemCount: number | null;
  status: string;
};

/** 출고 대상 품목 한 줄 — 키는 청구상세 순번 */
export type IssueItemRow = {
  id: number;
  turn: string;
  category: string;
  itemCode: string;
  itemName: string;
  spec: string;
  requestQty: number | null;
  /** 누적출고수량 */
  issuedQty: number | null;
  remainQty: number | null;
  /** 현재고 (모든 창고 합계) — 재고 목록에서 못 찾으면 빈 칸 */
  stockQty: number | null;
  /** 이번 출고수량 — 화면에서만 쓰고 POST 의 items[].outQty 로 보낸다 */
  issueQty: number | null;
  unit: string;
  reason: string;
  remark: string;
  status: string;
  /** 잔량이 없으면 체크도 수량 입력도 막는다 */
  locked: boolean;
};

/** 출고불출내역 한 줄 — 키는 `출고번호::출고순번` */
export type IssueHistoryRow = {
  id: string;
  issueNo: string;
  issueSeq: number;
  issueDate: string;
  requestDate: string;
  requestNo: string;
  requestSeq: number | null;
  category: string;
  itemCode: string;
  itemName: string;
  spec: string;
  unit: string;
  requestQty: number | null;
  issueQty: number | null;
  remainQty: number | null;
  reason: string;
  department: string;
  requester: string;
  remark: string;
  /** 마감된 이력 — 삭제할 수 없다 */
  closed: boolean;
};
