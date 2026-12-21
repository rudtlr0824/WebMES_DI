import type { DayOffItem } from "../api/types";

/** 화면용 휴무일 행 */
export type Holiday = {
  /** yyyy-MM-dd (expt_dt) */
  date: string;
  /** 비고 (expt_rmk) */
  remark: string;
};

/** 백엔드는 snake_case(expt_dt) 또는 camelCase(exptDt) 둘 다 올 수 있음 */
export function mapDayOffToHoliday(item: DayOffItem): Holiday {
  const r = item as Record<string, unknown>;
  const date = String(item.expt_dt ?? r.exptDt ?? "").slice(0, 10);
  const rmk = item.expt_rmk ?? (r.exptRmk as string | null | undefined);
  return { date, remark: rmk == null ? "" : String(rmk) };
}
