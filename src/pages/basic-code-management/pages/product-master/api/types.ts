/** GET `/cd/mtrl/itm/list` — `items[]` elementi (camelCase, Swagger) */
export type CdMtrlItmListItem = {
  rn?: number;
  chnlCd?: string;
  itmCd?: string;
  mtrlItmSeq?: number;
  mtrlItmCd?: string;
  mtrlItmNm?: string;
  itmSzNm?: string;
  useQty?: number;
  routCd?: string;
  creUsrId?: string;
  updUsrId?: string;
};

export type CdMtrlItmListResponse = {
  items?: CdMtrlItmListItem[];
  count?: number;
};

export type CdMtrlItmCreatePayload = {
  itmCd: string;
  mtrlItmCd: string;
  useQty: number;
  routCd: string;
};

export type CdMtrlItmUpdatePayload = {
  itmCd: string;
  mtrlItmCd: string;
  mtrlItmSeq: number;
  useQty: number;
};

export type CdMtrlItmDeletePayload = {
  itmCd: string;
  mtrlItmCd: string;
  mtrlItmSeq: number;
};

/** GET `/cd/itm/rout/list` — `items[]` elementi */
export type CdItmRoutListItem = {
  rn?: number;
  chnlCd?: string;
  itmCd?: string;
  itmNm?: string;
  routCd?: string;
  routNm?: string;
  routSeq?: number;
  prodClssCd?: string;
  prodClssNm?: string;
  locCd?: string;
  updUsrId?: string;
};

export type CdItmRoutListResponse = {
  items?: CdItmRoutListItem[];
  count?: number;
};

export type CdItmRoutCreatePayload = {
  itmCd: string;
  routCd: string;
  prodClssCd: string;
};

export type CdItmRoutUpdatePayload = {
  itmCd: string;
  routSeq: number;
};

export type CdItmRoutSeqUpdatePayload = {
  itmCd: string;
  routCd: string;
  routSeq: number;
};

export type CdItmRoutDeletePayload = {
  itmCd: string;
  routCd: string;
  routSeq: number;
};

/** GET `/cd/rout` — 공정유형 ro‘yxati */
export type CdRoutListItem = {
  rn?: number;
  routOrdSeq?: number;
  routCd?: string;
  routNm?: string;
  chnlCd?: string;
  locCd?: string;
  routRmk?: string;
};
