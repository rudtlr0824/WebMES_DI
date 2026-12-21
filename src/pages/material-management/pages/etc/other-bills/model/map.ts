import type { RequestDetailItem, RequestMasterItem } from "../api";
import type { RequestItemRow, RequestRow } from "./types";

const toText = (v?: string | number | null): string =>
  v === null || v === undefined ? "" : String(v);

const toNumOrNull = (v?: string | number | null): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export const toRequestRow = (item: RequestMasterItem): RequestRow => ({
  id: item.rqstItmNo,
  isNew: false,
  turn: toText(item.rn),
  rqstItmNo: item.rqstItmNo,
  rqstDt: toText(item.rqstDt).slice(0, 10),
  rqstDeptId: toText(item.rqstDeptId),
  rqstUsrId: toText(item.rqstUsrId),
});

export const toRequestItemRow = (item: RequestDetailItem): RequestItemRow => {
  const outQty = toNumOrNull(item.rqstOutQty) ?? 0;
  return {
    _localId: `seq::${item.rqstItmSeq}`,
    isNew: false,
    rqstItmSeq: item.rqstItmSeq,
    rqstItmCd: toText(item.rqstItmCd),
    itmNm: toText(item.itmNm),
    itmSzNm: toText(item.itmSzNm),
    uomCd: toText(item.uomCd),
    rqstItmQty: toNumOrNull(item.rqstItmQty),
    rqstItmRsn: toText(item.rqstItmRsn),
    rqstItmRmk: toText(item.rqstItmRmk),
    rqstOutQty: outQty,
    // 서버가 정한 값을 따르되, 불출수량이 있으면 어쨌든 막는다 (명세 8)
    editable: item.editableFlg !== "N" && outQty < 1,
  };
};

/** 수량은 문자열로 보낸다 — Decimal 정밀도를 지키려는 명세 10 의 권장 */
export const toQtyText = (value: number | null): string =>
  value === null ? "" : String(value);
