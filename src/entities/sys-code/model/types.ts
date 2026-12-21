/** GET /sys/code — list item */
export type SysCodeListItem = {
  clssTpCd: string;
  clssTpNm: string;
  sysFlg: string;
  sysAreaCd: string;
  clssCdDesc: string;
  deltFlg: string;
  chnlCd?: string;
};

/** GET /sys/code/detail/{clss_tp_cd} — detail row */
export type SysCodeDetailItem = {
  clssTpCd?: string;
  clssCd: string;
  clssDesc: string;
  useStDt: string;
  useEndDt: string;
  clssOrdSeq: number;
  deltFlg: string;
  chnlCd?: string;
};

export type SysCodePayload = {
  clssTpCd: string;
  clssTpNm: string;
  sysFlg: string;
  sysAreaCd: string;
  clssCdDesc: string;
  deltFlg: string;
};

export type SysCodeDetailPayload = {
  clssTpCd: string;
  clssCd: string;
  clssDesc: string;
  useStDt: string;
  useEndDt: string;
  clssOrdSeq: number;
  deltFlg: string;
};
