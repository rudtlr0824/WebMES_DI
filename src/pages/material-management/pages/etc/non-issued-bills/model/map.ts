import type { SysUserNames } from "@/entities/sys-user";
import type { IssueDetailItem, IssueHistoryItem, IssueMasterItem } from "../api";
import type { IssueHistoryRow, IssueItemRow, IssueRequestRow } from "./types";

/** 품목마스터에서 찾는 이름 — 상세 API 에는 분류·단위명이 없다 */
export type ItemNames = {
  /** 품번 → 품목분류명 (L-001, 출고불출내역의 itmGrpNm 과 같은 기준) */
  categories: Map<string, string>;
  /** 단위코드 → 단위명 */
  units: Map<string, string>;
};

const toText = (v?: string | number | null): string =>
  v === null || v === undefined ? "" : String(v);

const toDateStr = (v?: string | null): string =>
  v ? String(v).slice(0, 10) : "";

/** 값이 없으면 빈 칸 — 0 으로 바꾸면 "없음" 과 "0" 이 구분되지 않는다 (명세 API ④) */
const toNumOrNull = (v?: string | number | null): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const nameOf = (map: Map<string, string>, id: string) => map.get(id) ?? id;

export const toIssueRequestRow = (
  item: IssueMasterItem,
  index: number,
  names: SysUserNames,
): IssueRequestRow => ({
  id: item.rqstItmNo,
  turn: toText(item.rn ?? index + 1),
  requestDate: toDateStr(item.rqstDt),
  requestNo: item.rqstItmNo,
  // 이름을 못 찾으면 ID 를 그대로 보인다
  department: nameOf(names.departments, toText(item.rqstDeptId)),
  requester: nameOf(names.users, toText(item.rqstUsrId)),
  itemCount: item.itmCnt ?? null,
  issuedItemCount: item.outItmCnt ?? null,
  status: toText(item.outStsNm),
});

export const toIssueItemRow = (
  item: IssueDetailItem,
  itemNames: ItemNames,
  stock: Map<string, number>,
): IssueItemRow => {
  const itemCode = toText(item.rqstItmCd);
  const uomCd = toText(item.uomCd);
  const remainQty = toNumOrNull(item.rmnQty);
  const locked = item.outPossFlg === "N" || !(Number(remainQty) > 0);
  return {
    id: item.rqstItmSeq,
    turn: toText(item.rn ?? item.rqstItmSeq),
    category: itemNames.categories.get(itemCode) ?? "",
    itemCode,
    itemName: toText(item.itmNm),
    spec: toText(item.itmSzNm),
    requestQty: toNumOrNull(item.rqstItmQty),
    issuedQty: toNumOrNull(item.outQty),
    remainQty,
    stockQty: stock.get(itemCode) ?? null,
    // 잔량만큼 내보내는 것이 기본 ([1600] 가입고와 같다). 출고는 정수만 받으므로
    // 잔량이 소수면 비워 두고 직접 넣게 한다
    issueQty:
      !locked && Number.isInteger(remainQty) ? (remainQty as number) : null,
    unit: nameOf(itemNames.units, uomCd),
    reason: toText(item.rqstItmRsn),
    remark: toText(item.rqstItmRmk),
    status: toText(item.outStsNm),
    locked,
  };
};

export const toIssueHistoryRow = (
  item: IssueHistoryItem,
  names: SysUserNames,
  itemNames: ItemNames,
): IssueHistoryRow => ({
  id: `${item.insrlNo}::${item.insrlSeq}`,
  issueNo: item.insrlNo,
  issueSeq: item.insrlSeq,
  issueDate: toDateStr(item.inaudDt),
  requestDate: toDateStr(item.rqstDt),
  requestNo: toText(item.rqstItmNo),
  requestSeq: item.rqstItmSeq ?? null,
  category: toText(item.itmGrpNm),
  itemCode: toText(item.itmCd),
  itemName: toText(item.itmNm),
  spec: toText(item.itmSzNm),
  unit: nameOf(itemNames.units, toText(item.uomCd)),
  requestQty: toNumOrNull(item.rqstItmQty),
  issueQty: toNumOrNull(item.inaudQty),
  remainQty: toNumOrNull(item.rmnQty),
  reason: toText(item.rqstItmRsn),
  department: nameOf(names.departments, toText(item.rqstDeptId)),
  requester: nameOf(names.users, toText(item.rqstUsrId)),
  remark: toText(item.rqstItmRmk),
  closed: item.clzFlg === "Y" || Boolean(item.inaudClzDt),
});
