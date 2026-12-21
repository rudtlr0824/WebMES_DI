export type LoginStatus = {
  pgmClssCd: string;
  pgmClssNm: string;
  lginUsrNm: string;
  lginUsrId: string;
  lginStDt: string;
  lginEndDt: string;
  lginMm: number;
};

export type LoginStatusParams = {
  fm_dt: string;
  to_dt: string;
};
