import type { SysUserNames } from "@/entities/sys-user";
import type { RequestStatusItem } from "../api";
import type { RequestStatusRow } from "./types";

const toDateStr = (v?: string | null): string =>
  v ? String(v).slice(0, 10) : "";

const toText = (v?: string | number | null): string =>
  v === null || v === undefined ? "" : String(v);

/** 값이 없으면 빈 칸 — 0 으로 바꾸면 "없음" 과 "0" 이 구분되지 않는다 */
const toNumOrNull = (v?: string | number | null): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/** 요청부서·요청자 ID 는 `toSysUserNames` (entities/sys-user) 로 이름을 찾는다 */
export const mapRequestStatusToRow = (
  item: RequestStatusItem,
  index: number,
  names: SysUserNames,
): RequestStatusRow => {
  const deptId = toText(item.rqstDeptId);
  const usrId = toText(item.rqstUsrId);
  return {
    // 응답에 고유 키가 없다 — 청구번호·순번 + 불출번호·순번이 한 줄을 가른다
    id: [
      toText(item.rqstItmNo),
      toText(item.rqstItmSeq),
      toText(item.insrlNo),
      toText(item.insrlSeq),
      item.rn ?? index,
    ].join("::"),
    requestDate: toDateStr(item.rqstDt),
    requestNo: toText(item.rqstItmNo),
    requestSeq: item.rqstItmSeq ?? null,
    issueNo: toText(item.insrlNo),
    issueSeq: item.insrlSeq ?? null,
    category: toText(item.itmGrpNm),
    itemCode: toText(item.itmCd),
    itemName: toText(item.itmNm),
    spec: toText(item.itmSzNm),
    requestQty: toNumOrNull(item.rqstItmQty),
    // 불출 전 줄은 서버가 "0.00000" 을 준다 — 명세대로 0 으로 보인다
    issueQty: toNumOrNull(item.inaudQty),
    remainQty: toNumOrNull(item.rmnQty),
    reason: toText(item.rqstItmRsn),
    // 이름을 못 찾으면 ID 를 그대로 보인다
    department: names.departments.get(deptId) ?? deptId,
    requester: names.users.get(usrId) ?? usrId,
    remark: toText(item.rqstItmRmk),
  };
};
