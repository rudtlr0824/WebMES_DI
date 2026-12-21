/** GET `/cd/item-rep` — ItmRepListResponse */
export type ItmRepListItem = {
  chnlCd?: string;
  /** 품번 */
  carTpCd?: string;
  /** 품명 */
  carTpNm?: string;
  /** 비고 */
  carTpSubNm?: string;
  coCd?: string;
  coNm?: string;
  deltFlg?: string;
};

/** POST/PUT `/cd/item-rep` body */
export type ItmRepWritePayload = {
  carTpCd: string;
  carTpNm: string;
  carTpSubNm: string;
  coCd?: string;
  deltFlg?: string;
};

/** POST/PUT/DELETE 응답 — result>0 성공 */
export type ItmRepWriteResponse = {
  result: number;
  message: string;
};
