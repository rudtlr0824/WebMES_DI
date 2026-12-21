/**
 * GET `/cd/mold` javobi — Swagger **camelCase** (backend ustunlari `docs/basic-code.md` jadvalida UPPER_SNAKE bilan).
 */
export type CdMoldListItem = {
  rn?: number;
  chnlCd?: string;
  moldNo?: string;
  moldSeq?: number;
  gbn?: string;
  moldNm?: string;
  moldSz?: string;
  itmCd?: string;
  itmNm?: string;
  moldMakeDt?: string;
  moldGrdCd?: string;
  gnteShotQty?: number;
  makeCoCd?: string;
  makeCoNm?: string;
  useShotQty?: number;
  moldCapaQty?: number;
  cycTime?: number;
  prsCd?: string;
  prsNm?: string;
  prsureVal?: number;
  /** Backend `DISCRD_DT` — ixtiyoriy, `YYYY-MM-DD` yoki bo‘sh qator */
  discrdDt?: string;
  /** Backend `DISCRD_RSN` — ixtiyoriy matn */
  discrdRsn?: string;
  moldRmk?: string;
  deltFlg?: string;
  uomWgt?: number;
  uomRunWgt?: number;
};

/** POST `/cd/mold` — `gbn` yo‘q (`docs/basic-code.md`) */
export type CdMoldWritePayload = {
  moldNo: string;
  moldSeq: number;
  moldNm: string;
  moldSz: string;
  itmCd: string;
  moldMakeDt: string;
  moldGrdCd: string;
  gnteShotQty: number;
  makeCoCd: string;
  useShotQty: number;
  moldCapaQty: number;
  cycTime: number;
  prsCd: string;
  prsureVal: number;
  /** `DISCRD_DT` — string (`YYYY-MM-DD` yoki `""`) */
  discrdDt: string;
  /** `DISCRD_RSN` — string */
  discrdRsn: string;
  moldRmk: string;
  deltFlg: string;
  uomWgt: number;
  uomRunWgt: number;
};

/** PUT `/cd/mold` — POST body + `gbn` */
export type CdMoldUpdatePayload = CdMoldWritePayload & {
  gbn: string;
};

/** DELETE `/cd/mold` — body */
export type CdMoldDeletePayload = {
  gbn: string;
};

/** GET `/cd/co-call` — 제작업체 combo (spec: parameter `null`) */
export type CdCoCallItem = {
  coCd?: string;
  coNm?: string;
  makeCoCd?: string;
  makeCoNm?: string;
};
