import type { SalesReturnItem } from "@/entities/sales-return";

/** 반품현황 한 줄 = 반품 상세 한 건 (반품번호 + 반품순번) */
export type ReturnStatusRow = {
  id: string;
  rn: number;
  rtnNo: string;
  rtnDt: string;
  orgInsrlNo: string;
  slRlseNo: string;
  coNm: string;
  itmCd: string;
  itmNm: string;
  itmSzNm: string;
  rtnQty: number | null;
  rtnPrc: number | null;
  rtnAmt: number | null;
  rtnSt: string;
  rtnStNm: string;
  rtnInaudNo: string;
  /** 입고창고 이름 (코드 L-100 → 이름, 모르면 코드) */
  rtnLoc: string;
  /** 승인담당자 이름 (사용자 ID → 이름, 모르면 ID) */
  aprvUsr: string;
  aprvDt: string;
  rtnRsn: string;
  rtnRmk: string;
};

const toNumber = (value: string | null) => {
  if (value === null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

export const toReturnStatusRow = (
  item: SalesReturnItem,
  names: { warehouse: Map<string, string>; user: Map<string, string> },
): ReturnStatusRow => ({
  id: `${item.rtnNo}-${item.rtnSeq}`,
  rn: item.rn,
  rtnNo: item.rtnNo,
  rtnDt: item.rtnDt ?? "",
  orgInsrlNo: item.orgInsrlNo ?? "",
  slRlseNo: item.slRlseNo ?? "",
  coNm: item.coNm ?? "",
  itmCd: item.itmCd ?? "",
  itmNm: item.itmNm ?? "",
  itmSzNm: item.itmSzNm ?? "",
  rtnQty: toNumber(item.rtnQty),
  rtnPrc: toNumber(item.rtnPrc),
  rtnAmt: toNumber(item.rtnAmt),
  rtnSt: item.rtnSt ?? "",
  rtnStNm: item.rtnStNm ?? "",
  rtnInaudNo: item.rtnInaudNo ?? "",
  rtnLoc: item.rtnLocCd ? (names.warehouse.get(item.rtnLocCd) ?? item.rtnLocCd) : "",
  aprvUsr: item.aprvUsrId ? (names.user.get(item.aprvUsrId) ?? item.aprvUsrId) : "",
  aprvDt: item.aprvDt ?? "",
  rtnRsn: item.rtnRsn ?? "",
  rtnRmk: item.rtnRmk ?? "",
});

/** 조회단 `검색` — 받은 목록에서 바로 거른다 (서버 검색 없음, 노션 6-2) */
export const matchesSearch = (row: ReturnStatusRow, term: string) =>
  [
    row.rtnNo,
    row.orgInsrlNo,
    row.slRlseNo,
    row.coNm,
    row.itmCd,
    row.itmNm,
    row.itmSzNm,
    row.rtnStNm,
    row.rtnInaudNo,
    row.rtnRsn,
    row.rtnRmk,
  ]
    .join(" ")
    .toLowerCase()
    .includes(term);
