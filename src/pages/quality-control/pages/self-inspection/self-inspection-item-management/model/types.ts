export type WipRow = {
  itmCd: string;
  itmNm: string;
  itmSzNm: string;
};

export type QualitativeRow = {
  id: string;
  rn: number;
  inspSeq: string;
  itmCd: string;
  inspN1stClssNm: string;
  /** 규격설명 — 정성적 표에서 편집 */
  inspN2ndClssNm: string;
  inspN3rdClssNm: string;
  inspChrTrueVal: string;
  custItmCd: string;
  inspTpCd: "S" | "N";
  isNew?: boolean;
};

export type QuantitativeRow = {
  id: string;
  rn: number;
  inspSeq: string;
  itmCd: string;
  inspN1stClssNm: string;
  /** 정량적 표에는 없지만 저장 때 서버 값을 그대로 돌려준다 */
  inspN2ndClssNm: string;
  inspN3rdClssNm: string;
  inspNoTolVal: string;
  inspMaxVal: string;
  inspMinVal: string;
  custItmCd: string;
  inspTpCd: "S" | "N";
  isNew?: boolean;
};

export type SelfInspectionPopupType =
  | "initial"
  | "delete-ask"
  | "delete-done"
  | "save-done"
  | "save-required"
  | "message";

export type InspectionTab = "qualitative" | "quantitative";
