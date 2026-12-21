import type {
  SalesReturnIgsItem,
  SalesReturnInsertRequest,
  SalesReturnItem,
  SalesReturnUpdateRequest,
} from "@/entities/sales-return";

/** Decimal 문자열 → 숫자, 비었으면 0 */
export const toNumber = (value: string | number | null | undefined) => {
  if (value === null || value === undefined || value === "") return 0;
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

/** 반품 입고창고 기본값 — 본사창고 (L-100 `100`, 지금까지의 반품이 모두 여기로 들어왔다) */
export const DEFAULT_RETURN_LOC_CD = "100";

/** 위 `출고 목록` 한 줄 */
export type ShipmentRow = {
  /** 출고번호 + 출고순번 */
  id: string;
  insrlNo: string;
  insrlSeq: number;
  coNo: string;
  coNm: string;
  areaCd: string;
  slRlseNo: string;
  itmCd: string;
  itmNm: string;
  itmSzNm: string;
  inaudDt: string;
  outQty: number;
  /** 기반품수량 — 지금까지 신청한 반품 (취소 제외) */
  rtnQty: number;
  rtnAvailQty: number;
  outPrc: number;
  outAmt: number;
};

export const toShipmentRow = (item: SalesReturnIgsItem): ShipmentRow => ({
  id: `${item.insrlNo}-${item.insrlSeq}`,
  insrlNo: item.insrlNo,
  insrlSeq: Number(item.insrlSeq),
  coNo: item.coNo ?? "",
  coNm: item.coNm ?? "",
  areaCd: item.areaCd ?? "",
  slRlseNo: item.slRlseNo ?? "",
  itmCd: item.itmCd ?? "",
  itmNm: item.itmNm ?? "",
  itmSzNm: item.itmSzNm ?? "",
  inaudDt: item.inaudDt ?? "",
  outQty: toNumber(item.outQty),
  rtnQty: toNumber(item.rtnQty),
  rtnAvailQty: toNumber(item.rtnAvailQty),
  outPrc: toNumber(item.outPrc),
  outAmt: toNumber(item.outAmt),
});

/** 조회단 `검색` — 받은 출고 목록에서 바로 거른다 (서버 검색 없음, 노션 4-1) */
export const matchesSearch = (row: ShipmentRow, term: string) =>
  [row.insrlNo, row.coNm, row.slRlseNo, row.itmCd, row.itmNm, row.itmSzNm, row.inaudDt]
    .join(" ")
    .toLowerCase()
    .includes(term);

/** 아래 `반품 등록 내역` 한 줄 — 저장된 반품이거나, 행추가로 만든 새 반품 */
export type ReturnLine = {
  /** 저장된 것은 `반품번호-순번`, 새 것은 `new-N` */
  key: string;
  isNew: boolean;
  rtnNo: string;
  rtnSeq: number | null;
  rtnDt: string;
  orgInsrlNo: string;
  orgInsrlSeq: number;
  slRlseNo: string;
  itmCd: string;
  itmNm: string;
  itmSzNm: string;
  rtnQty: number;
  rtnPrc: number;
  rtnTaxAmt: number;
  rtnRsn: string;
  rtnLocCd: string;
  rtnRmk: string;
  /** R 승인대기 · A 승인완료 · C 신청취소 (새 것은 비어 있다) */
  rtnSt: string;
  rtnStNm: string;
};

export const fromReturnItem = (item: SalesReturnItem): ReturnLine => ({
  key: `${item.rtnNo}-${item.rtnSeq}`,
  isNew: false,
  rtnNo: item.rtnNo,
  rtnSeq: Number(item.rtnSeq),
  rtnDt: item.rtnDt ?? "",
  orgInsrlNo: item.orgInsrlNo ?? "",
  orgInsrlSeq: Number(item.orgInsrlSeq ?? 0),
  slRlseNo: item.slRlseNo ?? "",
  itmCd: item.itmCd ?? "",
  itmNm: item.itmNm ?? "",
  itmSzNm: item.itmSzNm ?? "",
  rtnQty: toNumber(item.rtnQty),
  rtnPrc: toNumber(item.rtnPrc),
  rtnTaxAmt: toNumber(item.rtnTaxAmt),
  rtnRsn: item.rtnRsn ?? "",
  rtnLocCd: item.rtnLocCd ?? "",
  rtnRmk: item.rtnRmk ?? "",
  rtnSt: item.rtnSt ?? "",
  rtnStNm: item.rtnStNm ?? "",
});

/** 행추가 — 고른 출고에서 품목 · 단가를 가져온 새 반품 (수량은 직접 넣는다) */
export const newLine = (shipment: ShipmentRow, date: string, n: number): ReturnLine => ({
  key: `new-${n}`,
  isNew: true,
  rtnNo: "",
  rtnSeq: null,
  rtnDt: date,
  orgInsrlNo: shipment.insrlNo,
  orgInsrlSeq: shipment.insrlSeq,
  slRlseNo: shipment.slRlseNo,
  itmCd: shipment.itmCd,
  itmNm: shipment.itmNm,
  itmSzNm: shipment.itmSzNm,
  rtnQty: 0,
  rtnPrc: shipment.outPrc,
  rtnTaxAmt: 0,
  rtnRsn: "",
  rtnLocCd: DEFAULT_RETURN_LOC_CD,
  rtnRmk: "",
  rtnSt: "",
  rtnStNm: "",
});

/** 고칠 수 있는 줄 — 새 반품, 또는 승인대기(R) */
export const isEditable = (line: ReturnLine) => line.isNew || line.rtnSt === "R";

/** 공급가액 = 반품수량 × 반품단가 (원 단위 반올림 — 서버 값이 최종) */
export const supplyOf = (line: Pick<ReturnLine, "rtnQty" | "rtnPrc">) =>
  Math.round(line.rtnQty * line.rtnPrc);

/** 표에 보이는 한 줄 — 공급가액 · 반품금액은 계산 값 */
export type ReturnLineRow = ReturnLine & { rtnSupplyAmt: number; rtnAmt: number };

export const toLineRow = (line: ReturnLine): ReturnLineRow => {
  const supply = supplyOf(line);
  return { ...line, rtnSupplyAmt: supply, rtnAmt: supply + line.rtnTaxAmt };
};

/** 저장할 것 — 새 반품과, 저장된 값과 달라진 승인대기 반품 */
export const changesOf = (lines: ReturnLine[], saved: ReturnLine[]) => {
  const savedByKey = new Map(saved.map((line) => [line.key, line]));
  const added = lines.filter((line) => line.isNew);
  const edited = lines.filter((line) => {
    if (line.isNew || line.rtnSt !== "R") return false;
    const before = savedByKey.get(line.key);
    return before !== undefined && JSON.stringify(before) !== JSON.stringify(line);
  });
  return { added, edited, savedByKey };
};

const QTY_DECIMALS = /^\d+(\.\d{1,5})?$/;

/** 저장 전 확인 — 문제가 있으면 안내 문구, 없으면 null (최종 검증은 서버) */
export const validateLines = (
  lines: ReturnLine[],
  saved: ReturnLine[],
  shipment: ShipmentRow,
): string | null => {
  const { added, edited, savedByKey } = changesOf(lines, saved);
  for (const line of [...added, ...edited]) {
    const name = line.rtnNo || "새 반품";
    if (!line.rtnDt) return `반품일자를 입력해 주세요. (${name})`;
    if (!(line.rtnQty > 0)) return `반품수량을 입력해 주세요. (${name})`;
    if (!QTY_DECIMALS.test(String(line.rtnQty))) {
      return `반품수량은 소수 다섯째 자리까지 입력할 수 있습니다. (${name})`;
    }
    if (line.rtnPrc < 0 || line.rtnTaxAmt < 0) {
      return `단가 · 부가세는 0 이상이어야 합니다. (${name})`;
    }
  }
  // 반품가능수량 — 새로 늘어나는 수량(새 반품 + 고친 반품의 증가분)이 넘으면 안 된다
  const extra =
    added.reduce((sum, line) => sum + line.rtnQty, 0) +
    edited.reduce(
      (sum, line) => sum + line.rtnQty - (savedByKey.get(line.key)?.rtnQty ?? 0),
      0,
    );
  if (extra > shipment.rtnAvailQty + 1e-9) {
    return `반품수량이 반품가능수량(${shipment.rtnAvailQty})을 넘습니다.`;
  }
  return null;
};

const lineInput = (line: ReturnLine) => ({
  rtnQty: line.rtnQty,
  rtnPrc: line.rtnPrc,
  rtnTaxAmt: line.rtnTaxAmt,
  rtnRsnCd: null,
  rtnRsn: line.rtnRsn,
  rtnLocCd: line.rtnLocCd,
  rtnRmk: line.rtnRmk,
});

/** 새 반품 — 반품일자가 같은 것끼리 한 번에 등록한다 (반품일자는 마스터 값) */
export const toInsertRequests = (
  added: ReturnLine[],
  shipment: ShipmentRow,
  userId: string,
): SalesReturnInsertRequest[] => {
  const byDate = new Map<string, ReturnLine[]>();
  added.forEach((line) => byDate.set(line.rtnDt, [...(byDate.get(line.rtnDt) ?? []), line]));
  return [...byDate].map(([rtnDt, group]) => ({
    rtnDt,
    areaCd: shipment.areaCd,
    coNo: shipment.coNo,
    rtnUsrId: userId || null,
    rtnRmk: null,
    details: group.map((line) => ({
      orgInsrlNo: line.orgInsrlNo,
      orgInsrlSeq: line.orgInsrlSeq,
      ...lineInput(line),
      rtnRsn: line.rtnRsn || null,
      rtnRmk: line.rtnRmk || null,
    })),
  }));
};

/** 고친 승인대기 반품 — 글자 칸은 빈 문자열까지 그대로 (null 은 서버가 "유지" 로 읽는다) */
export const toUpdateRequest = (line: ReturnLine): SalesReturnUpdateRequest =>
  lineInput(line);
