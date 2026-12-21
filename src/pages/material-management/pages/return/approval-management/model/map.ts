import type { SalesReturnApprovalItem } from "@/entities/sales-return";

/** 승인관리 한 줄 = 반품 상세 한 건 (반품번호 + 반품순번) */
export type ApprovalRow = {
  id: string;
  rn: number;
  rtnNo: string;
  rtnSeq: number;
  orgInsrlNo: string;
  coNm: string;
  itmCd: string;
  itmNm: string;
  itmSzNm: string;
  rtnDt: string;
  rtnQty: number | null;
  rtnPrc: number | null;
  rtnAmt: number | null;
  /** 입고창고 이름 (코드 L-100 → 이름, 모르면 코드) */
  rtnLoc: string;
  /** 승인담당자 이름 (사용자 ID → 이름, 모르면 ID) — 승인 전에는 비어 있다 */
  aprvUsr: string;
  rtnSt: string;
  rtnStNm: string;
  rtnRsn: string;
  rtnRmk: string;
  /** 승인 · 승인해제 가능 (서버 플래그 — 최종 검증은 서버) */
  canApprove: boolean;
  canUndo: boolean;
};

const toNumber = (value: string | null) => {
  if (value === null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

export const toApprovalRow = (
  item: SalesReturnApprovalItem,
  names: { warehouse: Map<string, string>; user: Map<string, string> },
): ApprovalRow => ({
  id: `${item.rtnNo}-${item.rtnSeq}`,
  rn: item.rn,
  rtnNo: item.rtnNo,
  rtnSeq: Number(item.rtnSeq),
  orgInsrlNo: item.orgInsrlNo ?? "",
  coNm: item.coNm ?? "",
  itmCd: item.itmCd ?? "",
  itmNm: item.itmNm ?? "",
  itmSzNm: item.itmSzNm ?? "",
  rtnDt: item.rtnDt ?? "",
  rtnQty: toNumber(item.rtnQty),
  rtnPrc: toNumber(item.rtnPrc),
  rtnAmt: toNumber(item.rtnAmt),
  rtnLoc: item.rtnLocCd ? (names.warehouse.get(item.rtnLocCd) ?? item.rtnLocCd) : "",
  aprvUsr: item.aprvUsrId ? (names.user.get(item.aprvUsrId) ?? item.aprvUsrId) : "",
  rtnSt: item.rtnSt ?? "",
  rtnStNm: item.rtnStNm ?? "",
  rtnRsn: item.rtnRsn ?? "",
  rtnRmk: item.rtnRmk ?? "",
  // 노션 5-6: 입고승인은 승인대기 + aprvPossFlg Y, 승인해제는 승인완료 + undoPossFlg Y
  canApprove: item.rtnSt === "R" && item.aprvPossFlg === "Y",
  canUndo: item.rtnSt === "A" && item.undoPossFlg === "Y",
});

/** 조회단 `검색` — 받은 목록에서 바로 거른다 (서버 검색 없음, 노션 5-2.1) */
export const matchesSearch = (row: ApprovalRow, term: string) =>
  [
    row.rtnNo,
    row.orgInsrlNo,
    row.coNm,
    row.itmCd,
    row.itmNm,
    row.itmSzNm,
    row.rtnStNm,
    row.rtnRsn,
    row.rtnRmk,
  ]
    .join(" ")
    .toLowerCase()
    .includes(term);
