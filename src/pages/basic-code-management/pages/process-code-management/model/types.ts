/** Jadval qatori — GET `routCd`/`locCd`/… bilan `api/map.ts` orqali bog‘langan */
export interface ProcessCode {
  id: string;
  /** Yangi qator — `POST /cd/rout`; saqlangandan keyin ro‘yxat qayta yuklanadi */
  isNew?: boolean;
  /** 순서 — API: `routOrdSeq` / `rn` (ROUT_ORD_SEQ) */
  routOrdSeq: number;
  /** 공정코드 — API: `routCd` (ROUT_CD) */
  routCd: string;
  /** 공정명 — API: `routNm` (ROUT_NM) */
  routNm: string;
  /** 작업장 — API: `locCd` (LOC_CD), L-999 combo */
  locCd: string;
  /** 비고 — API / DB: `routRmk` (ROUT_RMK) */
  routRmk: string;
}

export type PopupType =
  | "initial"
  | "delete-ask"
  | "delete-done"
  | "save-done"
  | "error";
