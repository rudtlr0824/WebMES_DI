import type { MoldCode } from "../model/types";
import type {
  CdMoldListItem,
  CdMoldUpdatePayload,
  CdMoldWritePayload,
} from "./types";

export function normalizeMoldDate(v: string | undefined): string {
  if (!v) return "";
  const sliced = v.length >= 10 ? v.slice(0, 10) : v;
  return sliced.replaceAll("/", "-");
}

/** DELETE `/cd/mold` body — server `gbn` bo‘lmasa noyob kalit */
export function moldDeleteGbn(row: MoldCode): string {
  return row.gbn.trim() || `${row.moldNo.trim()}::${row.moldSeq}`;
}

export function mapMoldApiToRow(item: CdMoldListItem): MoldCode {
  const moldNo = item.moldNo ?? "";
  const moldSeq = item.moldSeq ?? 0;
  const id = `${moldNo}::${moldSeq}`;
  const makeCoCd = item.makeCoCd ?? "";
  const makeCoNm = item.makeCoNm ?? null;
  return {
    id,
    moldNo,
    moldSeq,
    moldNm: item.moldNm ?? "",
    makeCoNm,
    makeCoCd,
    gnteShotQty: item.gnteShotQty ?? 0,
    useShotQty: item.useShotQty ?? 0,
    moldRmk: item.moldRmk ?? "",
    gbn: item.gbn ?? "",
    moldSz: item.moldSz ?? "",
    itmCd: item.itmCd ?? "",
    moldMakeDt: normalizeMoldDate(item.moldMakeDt),
    moldGrdCd: item.moldGrdCd ?? "",
    moldCapaQty: item.moldCapaQty ?? 0,
    cycTime: item.cycTime ?? 0,
    prsCd: item.prsCd ?? "",
    prsureVal: item.prsureVal ?? 0,
    discrdDt: normalizeMoldDate(item.discrdDt),
    discrdRsn: item.discrdRsn ?? "",
    deltFlg: item.deltFlg ?? "N",
    uomWgt: item.uomWgt ?? 0,
    uomRunWgt: item.uomRunWgt ?? 0,
  };
}

function makeCoForPayload(row: MoldCode): string {
  return row.makeCoCd.trim();
}

/** POST `/cd/mold` — `docs/basic-code.md` */
export function rowToMoldWritePayload(row: MoldCode): CdMoldWritePayload {
  return {
    moldNo: row.moldNo.trim(),
    moldSeq: row.moldSeq,
    moldNm: row.moldNm.trim(),
    moldSz: row.moldSz.trim(),
    itmCd: row.itmCd.trim(),
    moldMakeDt: normalizeMoldDate(row.moldMakeDt),
    moldGrdCd: row.moldGrdCd.trim(),
    gnteShotQty: row.gnteShotQty ?? 0,
    makeCoCd: makeCoForPayload(row),
    useShotQty: row.useShotQty ?? 0,
    moldCapaQty: row.moldCapaQty ?? 0,
    cycTime: row.cycTime ?? 0,
    prsCd: row.prsCd.trim(),
    prsureVal: row.prsureVal ?? 0,
    discrdDt: normalizeMoldDate(row.discrdDt),
    discrdRsn: row.discrdRsn.trim(),
    moldRmk: row.moldRmk.trim(),
    deltFlg: row.deltFlg.trim() || "N",
    uomWgt: row.uomWgt ?? 0,
    uomRunWgt: row.uomRunWgt ?? 0,
  };
}

/** PUT `/cd/mold` */
export function rowToMoldUpdatePayload(row: MoldCode): CdMoldUpdatePayload {
  return {
    gbn: row.gbn.trim() || `${row.moldNo.trim()}::${row.moldSeq}`,
    ...rowToMoldWritePayload(row),
  };
}
