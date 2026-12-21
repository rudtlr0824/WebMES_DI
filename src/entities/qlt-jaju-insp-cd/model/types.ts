export type JajuInspCdParams = {
  itmCd: string;
  inspTpCd: "S" | "N";
};

export type JajuInspCd = {
  rn: number;
  inspSeq: string;
  itmCd: string;
  inspN1stClssNm: string;
  /** 규격설명 */
  inspN2ndClssNm?: string | null;
  inspN3rdClssNm?: string | null;
  inspChrTrueVal: string;
  inspNoTolVal: string;
  inspMaxVal: string;
  inspMinVal: string;
  custItmCd: string;
  inspTpCd: "S" | "N";
};

export type JajuImgParams = {
  itmCd: string;
};

export type JajuImgResponse = {
  inspItmImg: string;
};

export type JajuInspInsRow = {
  itmCd: string;
  inspN1stClssNm: string;
  inspN2ndClssNm: string;
  inspN3rdClssNm: string;
  inspTpCd: "S" | "N";
  inspChrTrueVal: string;
  inspMinVal: number;
  inspMaxVal: number;
  inspNoTolVal: number;
  inspOrdSeq: number;
  custItmCd: string;
};

export type JajuInspUpdRow = {
  itmCd: string;
  inspSeq: number;
  inspN1stClssNm: string;
  inspN2ndClssNm: string;
  inspN3rdClssNm: string;
  inspTpCd: "S" | "N";
  inspChrTrueVal: string;
  inspMinVal: number;
  inspMaxVal: number;
  inspNoTolVal: number;
  inspOrdSeq: number;
  custItmCd: string;
};

export type JajuInspDelBody = {
  itmCd: string;
  inspSeq: string;
  custItmCd: string;
  inspTpCd: "S" | "N";
};

export type JajuImgUploadBody = {
  itmCd: string;
  itmNm: string;
  itmCarNm: string;
  inspItmImg: string;
};

export type JajuMutationResponse = {
  rtnCd: string;
  rtnMsg: string;
};
