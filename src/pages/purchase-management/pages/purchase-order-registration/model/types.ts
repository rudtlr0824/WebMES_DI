export type MasterListItem = {
  /** 그리드 키 — 발주번호 */
  id: string;
  orderNumber: string;
  purchaser: string;
  /** 매입처코드 — 상세 목록 조회에 필요 */
  purchaserCode: string;
};

/**
 * 상세 정보 폼 값. 시안이 없어 `PurOrdMstSubItem` 에서 사용자가 다룰 수 있는
 * 항목만 뽑았다 — 나머지(등록자·등록일시·마감여부 등)는 읽기 전용으로 보여 준다.
 */
export type OrderInfoValues = {
  /** 발주번호 — 서버가 발번한다. 신규일 때는 빈 값 */
  orderNumber: string;
  /** 매입처코드 */
  purchaserCode: string;
  /** 발주일자 */
  orderDate: string;
  /** 납기일 */
  dueDate: string;
  /** 발주 품목코드 */
  itemCode: string;
  /** 발주명 */
  orderName: string;
  /** 계약명 */
  contractName: string;
  /** 지급조건 */
  paymentTerms: string;
  /** 비고 */
  note: string;
  /** 통화 단위 — 시스템분류코드 S-007 (KRW / USD / EUR / JPY / CNY) */
  currencyCode: string;
  /**
   * 새로 고른 첨부파일 — 저장할 때 `pur_doc_file`(내용) · `pur_doc_file_nm`
   * 으로 보낸다. 쓰기는 수정 API 만 받으므로 저장된 발주에서만 고를 수 있다
   */
  pendingFile: { name: string; data: string } | null;
};

/** 서버에 저장돼 있는 첨부파일 — 이름을 보여 주고 내려받게 한다 */
export type OrderInfoReadOnly = {
  fileName: string;
  /** `pur_doc_file` 내용 그대로 */
  fileData: string;
};

export type DetailsTableItem = {
  turn: string;
  /** 발주순번 — 수정·삭제 경로에 들어간다. 저장 전 새 행은 0 */
  purOrdSeq: number;
  productNumber: string;
  productName: string;
  standard: string;
  orderQuantity: number;
  unit: string;
  unitPrice: number;
  amount: number;
  itemDeliveryDate: string;
  itemRemarks: string;
};
