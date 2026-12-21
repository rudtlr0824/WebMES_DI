/** Jadval qator — UI ↔ API: `docs/basic-code.md` (설비코드관리) */
export interface EquipmentCode {
  id: string;
  rn: number;
  eqMdlNm: string;
  /** 이미지 — GET `eqSnorImg`, POST/PUT `eqImg` */
  eqImg: string;
  eqSnorNo: string;
  eqSnorImg: string;
  /** 설비 유형 (ko‘rinish: `eqTpNm`, yozuv: `eqTpCd`) */
  eqTpNm: string;
  eqTpCd: string;
  /** 코드 — `prodEqNo` */
  prodEqNo: string;
  eqNm: string;
  eqSzNm: string;
  eqQty: number;
  eqMkrNm: string;
  eqPurAmt: number;
  eqPurYrmon: string;
  eqGrdCd: string;
  usgDesc: string;
  chnlCd: string;
  inspDt: string;
  /** Speed(EA/hr) — `mnMtrCsmCtnt` */
  mnMtrCsmCtnt: string;
  /** 적정인원 — `ballStarAreaCtnt` */
  ballStarAreaCtnt: string;
  eqLocCd: string;
  eqLocNm: string;
  eqDesc: string;
  isNew?: boolean;
}

export type EquipmentCodePopupType =
  | "initial"
  | "delete-ask"
  | "delete-done"
  | "save-done"
  | "error";
