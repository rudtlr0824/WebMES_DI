/** 목록 한 줄 (시안 6718:69747) */
export type ClosingRow = {
  /** 그리드 키 — 품번. 같은 품번이 두 번 오지 않는다 */
  id: string;
  /** 분류 */
  category: string;
  /** 품번 */
  productNumber: string;
  productName: string;
  standard: string;
  /** 전월이월 */
  carriedOver: number;
  /** 입고수량 */
  inQuantity: number;
  /** 출고수량 */
  outQuantity: number;
  /** 월말재고 */
  closingStock: number;
};
