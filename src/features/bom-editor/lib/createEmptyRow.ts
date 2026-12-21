import type { BomRow } from "../model/types";

/** 새 행의 키에 붙이는 일련번호 — 저장된 행의 키(`saved-…`)와 겹치지 않는다 */
let newRowSeq = 0;

export const createEmptyBomRow = (nextRn: number): BomRow => {
  newRowSeq += 1;
  return {
    rowKey: `new-${newRowSeq}`,
    rn: nextRn,
    mtrl_itm_cd: "",
    mtrl_itm_nm: "",
    itm_sz_nm: "",
    use_qty: 0,
    rout_cd: "",
    rowStatus: "created",
  };
};