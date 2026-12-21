/** Grid row for 중분류 — maps to GET /sys/code/detail fields */
export type DetailCodeRow = {
  id: string;
  clssTpCd: string;
  clssCd: string;
  clssDesc: string;
  useStDt: string;
  useEndDt: string;
  clssOrdSeq: number;
  deltFlg: string;
  chnlCd?: string;
  isNew?: boolean;
};
