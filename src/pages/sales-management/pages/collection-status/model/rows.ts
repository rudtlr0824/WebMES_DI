import dayjs from "dayjs";
import type {
  CltStatusCoMonthItem,
  CltStatusHistoryItem,
  CltStatusOrderItem,
  CltStatusSummary,
} from "@/entities/collection";

/**
 * [1305] 수금현황 — 월별 채권관리 (노션 [영업관리 신규메뉴 개발 확인건] 3. 수금현황 최종,
 * 유진선 2026-10-26 "개발명세서 기준으로 개발"). 금액은 모두 DB 가 계산한 값을 그대로 보이고,
 * 화면에서 다시 계산하지 않는다 (음수 잔액도 그대로).
 */

/** 조회조건 — 단일 조회년월 (YYYY-MM), 영업지역 · 거래처는 비우면 전체 */
export type StatusConditions = {
  ym: string;
  areaCd: string;
  coNo: string;
};

export const thisMonth = () => dayjs().format("YYYY-MM");

export const initialConditions = (): StatusConditions => ({
  ym: thisMonth(),
  areaCd: "",
  coNo: "",
});

/** Decimal 문자열("-6914300.000") → 숫자 (비었으면 0) — 표시용 */
export const toNumber = (value: string | null | undefined) => {
  if (value === null || value === undefined || value === "") return 0;
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

/* ---------- 합계 — 소수 셋째 자리를 정수(천분의 1)로 더해 부동소수점 오차를 막는다 ---------- */

const MILLI = BigInt(1000);

const toMilli = (value: string | null | undefined): bigint => {
  const text = (value ?? "").trim();
  if (!/^-?\d+(\.\d+)?$/.test(text)) return BigInt(0);
  const negative = text.startsWith("-");
  const [whole, fraction = ""] = text.replace("-", "").split(".");
  const milli = BigInt(whole) * MILLI + BigInt(`${fraction}000`.slice(0, 3));
  return negative ? -milli : milli;
};

const sumDecimal = (values: (string | null)[]) =>
  Number(values.reduce((sum, value) => sum + toMilli(value), BigInt(0))) / 1000;

/* ---------- ② Summary KPI ---------- */

export type StatusSummaryView = {
  prevBalance: number;
  sales: number;
  collected: number;
  discount: number;
  balance: number;
  customerCount: number;
};

export const toSummaryView = (
  summary: CltStatusSummary | null | undefined,
): StatusSummaryView | null =>
  summary
    ? {
        prevBalance: toNumber(summary.totalPrevRmnAmt),
        sales: toNumber(summary.totalSaleAmt),
        collected: toNumber(summary.totalCltAmt),
        discount: toNumber(summary.totalDcAmt),
        balance: toNumber(summary.totalRmnAmt),
        customerCount: summary.coCnt ?? 0,
      }
    : null;

/* ---------- ③ 거래처별 월간 채권현황 ---------- */

export type CustomerMonthlyRow = {
  rn: number;
  coNo: string;
  /** 이름이 없으면 비운다 — 바로 옆에 거래처코드가 있다 */
  coNm: string;
  prevRmnAmt: number;
  curSaleAmt: number;
  curCltAmt: number;
  curDcAmt: number;
  rmnAmt: number;
};

export const toCustomerRows = (items: CltStatusCoMonthItem[]): CustomerMonthlyRow[] =>
  items
    .filter((item) => item.coNo)
    .map((item) => ({
      rn: item.rn,
      coNo: item.coNo ?? "",
      coNm: item.coNm ?? "",
      prevRmnAmt: toNumber(item.prevRmnAmt),
      curSaleAmt: toNumber(item.curSaleAmt),
      curCltAmt: toNumber(item.curCltAmt),
      curDcAmt: toNumber(item.curDcAmt),
      rmnAmt: toNumber(item.rmnAmt),
    }));

export type CustomerTotals = Pick<
  CustomerMonthlyRow,
  "prevRmnAmt" | "curSaleAmt" | "curCltAmt" | "curDcAmt" | "rmnAmt"
>;

/** 합계 행 — 받은 Decimal 문자열을 그대로 더한다 (전체 거래처면 Summary KPI 와 같다) */
export const toCustomerTotals = (items: CltStatusCoMonthItem[]): CustomerTotals => ({
  prevRmnAmt: sumDecimal(items.map((item) => item.prevRmnAmt)),
  curSaleAmt: sumDecimal(items.map((item) => item.curSaleAmt)),
  curCltAmt: sumDecimal(items.map((item) => item.curCltAmt)),
  curDcAmt: sumDecimal(items.map((item) => item.curDcAmt)),
  rmnAmt: sumDecimal(items.map((item) => item.rmnAmt)),
});

/* ---------- ④ 수주별 채권현황 ---------- */

export type OrderStatusRow = {
  rn: number;
  slRlseNo: string;
  slRlseDt: string;
  /** 이름이 없으면 코드를 보인다 (이 표에는 거래처코드 칸이 없다) */
  coNm: string;
  /** 최초 수주 전체 금액 — 출고매출이 아니다 */
  slAmt: number;
  prevRmnAmt: number;
  /** 당월 출고매출 */
  curSaleAmt: number;
  curCltAmt: number;
  curDcAmt: number;
  rmnAmt: number;
  cltSt: string;
  /** 수금상태 — 서버 이름 그대로 */
  cltStNm: string;
  lastCltDt: string;
  cltCnt: number;
};

export const toOrderRows = (items: CltStatusOrderItem[]): OrderStatusRow[] =>
  items
    .filter((item) => item.slRlseNo)
    .map((item) => ({
      rn: item.rn,
      slRlseNo: item.slRlseNo ?? "",
      slRlseDt: (item.slRlseDt ?? "").slice(0, 10),
      coNm: item.coNm || item.coNo || "",
      slAmt: toNumber(item.slAmt),
      prevRmnAmt: toNumber(item.prevRmnAmt),
      curSaleAmt: toNumber(item.curSaleAmt),
      curCltAmt: toNumber(item.curCltAmt),
      curDcAmt: toNumber(item.curDcAmt),
      rmnAmt: toNumber(item.rmnAmt),
      cltSt: item.cltSt ?? "",
      cltStNm: item.cltStNm ?? "",
      lastCltDt: (item.lastCltDt ?? "").slice(0, 10),
      cltCnt: item.cltCnt ?? 0,
    }));

/** 수금상태 색 — 미수 빨강 · 부분수금 파랑 · 완납 초록, 초과수금 · 금액없음은 기본 글자색 */
export const STATUS_TONE: Record<string, string> = {
  N: "unpaid",
  P: "partial",
  C: "paid",
};

/* ---------- ⑤ 수금이력 ---------- */

export type HistoryRow = {
  rn: number;
  cltBilNo: string;
  cltBilDt: string;
  /** 수금방법 · 입금정보 — 코드 이름 (모르는 코드는 코드 그대로) */
  method: string;
  deposit: string;
  bankAcctNm: string;
  cltUsrNm: string;
  /** 할인율 % */
  cltDcRt: number;
  /** 고른 수주에 적용된 실제 수금액 · 할인액 · 채권감소액 (수금번호 전체 금액이 아니다) */
  cltAmt: number;
  cltDcAmt: number;
  settleAmt: number;
  lossFlg: string;
  cltRmk: string;
  bilRmk: string;
};

export const toHistoryRows = (
  items: CltStatusHistoryItem[],
  methodNames: Map<string, string>,
  depositNames: Map<string, string>,
): HistoryRow[] =>
  items.map((item, index) => ({
    rn: item.rn ?? index + 1,
    cltBilNo: item.cltBilNo ?? "",
    cltBilDt: (item.cltBilDt ?? "").slice(0, 10),
    method: item.cltCd ? (methodNames.get(item.cltCd) ?? item.cltCd) : "",
    deposit: item.cltBilCd ? (depositNames.get(item.cltBilCd) ?? item.cltBilCd) : "",
    bankAcctNm: item.bankAcctNm ?? "",
    cltUsrNm: item.cltUsrNm ?? "",
    cltDcRt: toNumber(item.cltDcRt),
    cltAmt: toNumber(item.cltAmt),
    cltDcAmt: toNumber(item.cltDcAmt),
    settleAmt: toNumber(item.settleAmt),
    lossFlg: item.lossFlg === "Y" ? "Y" : "N",
    cltRmk: item.cltRmk ?? "",
    bilRmk: item.bilRmk ?? "",
  }));
