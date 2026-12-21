/** Grid row for 대분류 — maps to GET /sys/code fields */
export type MajorCodeRow = {
  id: string;
  clssTpCd: string;
  clssTpNm: string;
  sysFlg: string;
  sysAreaCd: string;
  clssCdDesc: string;
  deltFlg: string;
  chnlCd?: string;
  isNew?: boolean;
};
