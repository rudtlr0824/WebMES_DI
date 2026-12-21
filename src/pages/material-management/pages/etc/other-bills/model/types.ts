/** 청구서 목록 한 줄 — 저장 전 새 청구서는 `isNew` 이고 번호가 없다 */
export type RequestRow = {
  /** 그리드 키 — 저장된 청구서는 청구번호, 새 청구서는 `new::…` */
  id: string;
  isNew: boolean;
  /** 표시용 순번 (서버 rn) */
  turn: string;
  /** 청구번호 — 새 청구서는 빈칸 (저장하면 서버가 매긴다) */
  rqstItmNo: string;
  /** 청구일자 YYYY-MM-DD */
  rqstDt: string;
  rqstDeptId: string;
  rqstUsrId: string;
};

/** 청구 품목 내역 한 줄 */
export type RequestItemRow = {
  /** 그리드 키 — 저장된 품목은 `seq::순번`, 새 품목은 `new::…` */
  _localId: string;
  isNew: boolean;
  /** DB 상세 순번 — 수정·삭제 키. 새 품목은 0 */
  rqstItmSeq: number;
  rqstItmCd: string;
  itmNm: string;
  itmSzNm: string;
  uomCd: string;
  /** 청구수량 */
  rqstItmQty: number | null;
  rqstItmRsn: string;
  rqstItmRmk: string;
  /** 이미 불출된 수량 — 1 이상이면 수정·삭제할 수 없다 */
  rqstOutQty: number;
  /** 서버 editableFlg 가 Y 일 때만 (새 품목은 늘 true) */
  editable: boolean;
};
