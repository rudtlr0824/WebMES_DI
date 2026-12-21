/** GET `/cd/rout` — Swagger camelCase (`docs/basic-code.md`) */
export type CdRoutListItem = {
  rn?: number;
  routOrdSeq?: number;
  routCd?: string;
  routNm?: string;
  locCd?: string | null;
  /** 비고 — ROUT_RMK */
  routRmk?: string | null;
};

/** POST `/cd/rout` — `docs/basic-code.md` (Rout insert) */
export type CdRoutWritePayload = {
  routOrdSeq: number;
  routCd: string;
  routNm: string;
  locCd: string;
  routRmk: string;
};

/** PUT `/cd/rout` — insert body + `deltFlg` (Rout update) */
export type CdRoutUpdatePayload = CdRoutWritePayload & {
  deltFlg: string;
};

/** POST/PUT `/cd/rout` 응답 — `result > 0` 성공, 음수면 오류코드(+`message`) */
export type CdRoutWriteResponse = {
  result: number;
  message: string;
};
