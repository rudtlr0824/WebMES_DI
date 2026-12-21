/** GET `/cd/day-off` → items[] (백엔드 snake_case) */
export type DayOffItem = {
  chnl_cd?: string;
  /** 휴무일 — yyyy-MM-dd */
  expt_dt?: string;
  /** 비고 */
  expt_rmk?: string | null;
  upd_usr_id?: string | null;
};

/** POST/PUT `/cd/day-off` body */
export type DayOffWritePayload = {
  expt_dt: string;
  expt_rmk?: string;
};

/** DELETE `/cd/day-off` body */
export type DayOffDeletePayload = {
  expt_dt: string;
};
