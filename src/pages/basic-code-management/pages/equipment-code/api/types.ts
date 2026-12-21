/** GET `/cd/eq` — Swagger camelCase */
export type CdEqListItem = {
  rn?: number;
  prodEqNo?: string;
  eqMdlNm?: string;
  eqNm?: string;
  eqSzNm?: string;
  mnMtrCsmCtnt?: string;
  eqQty?: number;
  eqMkrNm?: string;
  eqPurAmt?: number;
  eqPurYrmon?: string;
  eqGrdCd?: string;
  ballStarAreaCtnt?: string;
  usgDesc?: string;
  eqLocCd?: string;
  eqLocNm?: string;
  eqDesc?: string;
  chnlCd?: string;
  inspDt?: string;
  eqImg?: string;
  eqSnorNo?: string;
  eqSnorImg?: string;
  eqTpCd?: string;
  eqTpNm?: string;
};

/** POST/PUT `/cd/eq` — basic-code.md */
export type EqWritePayload = {
  prodEqNo: string;
  eqMdlNm: string;
  eqNm: string;
  eqSzNm: string;
  mnMtrCsmCtnt: string;
  eqQty: number;
  eqMkrNm: string;
  eqPurAmt: number;
  eqPurYrmon: string;
  eqGrdCd: string;
  ballStarAreaCtnt: string;
  usgDesc: string;
  eqLocCd: string;
  eqDesc: string;
  inspDt: string;
  eqImg: string;
  eqTpCd: string;
};
