/** 금형코드관리 — jadval qatori; saqlashda Swagger POST/PUT maydonlari `map.ts` orqali to‘ldiriladi */
export interface MoldCode {
  /** Grid `keyExpr` — saqlangan: `moldNo::moldSeq`, yangi: `Guid` */
  id: string;
  moldNo: string;
  moldSeq: number;
  moldNm: string;
  /** UI — 제작업체 nomi (lookup); backend null bo‘lishi mumkin */
  makeCoNm: string | null;
  /** POST/PUT — 반드시 `makeCoCd` (clssCd) yuboriladi */
  makeCoCd: string;
  gnteShotQty: number | null;
  useShotQty: number | null;
  moldRmk: string;
  /** PUT va DELETE body; GET dan kelmasa fallback `map.ts` da */
  gbn: string;
  moldSz: string;
  itmCd: string;
  moldMakeDt: string;
  moldGrdCd: string;
  moldCapaQty: number | null;
  cycTime: number | null;
  prsCd: string;
  prsureVal: number | null;
  /** 폐기일자 — `DISCRD_DT`; `YYYY-MM-DD` yoki bo‘sh */
  discrdDt: string;
  /** 폐기사유 — `DISCRD_RSN` */
  discrdRsn: string;
  deltFlg: string;
  uomWgt: number | null;
  uomRunWgt: number | null;
  isNew?: boolean;
}

export type MoldCodePopupType =
  | "initial"
  | "delete-ask"
  | "delete-done"
  | "save-done"
  | "save-required"
  | "message";
