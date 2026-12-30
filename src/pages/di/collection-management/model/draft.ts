import {
  COLLECTION_AREA_CD,
  type CltBilDetail,
  type CltBilInsertRequest,
  type CltBilMstItem,
  type CltBilUpdateRequest,
} from "@/pages/di/collection";

/** Decimal 문자열("100000.000") → 숫자, 비었으면 0 */
export const toNumber = (value: string | null | undefined) => {
  if (value === null || value === undefined || value === "") return 0;
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

/** 수주별 수금내역 한 줄 — 수금에 넣은 금액과, 그 수주의 금액 기준 */
export type DraftItem = {
  slRlseNo: string;
  /** 작업매출 */
  orderAmount: number;
  /** 기수금액 — 신규: 지금까지의 실제 수금, 수정: 이 수금을 포함한 누적 (노션 8-3) */
  collected: number;
  /** 미수잔액 — 서버 값 그대로 (작업매출 − 실제 수금 − 할인) */
  balance: number;
  /** 수금액 + 할인액으로 정리할 수 있는 한도 — 신규: 미수잔액, 수정: maxEditAmt */
  limit: number;
  /** 금회 실제 수금액 (할인액 제외) */
  amount: number;
  remark: string;
};

/** 오른쪽 수금등록 폼이 고치는 수금 — cltBilNo 가 없으면 새 수금 */
export type CollectionDraft = {
  version?: number;
  cltBilNo: string | null;
  areaCd: string;
  cltBilDt: string;
  coNo: string;
  coNm: string;
  /** 담당자명 */
  cltUsrNm: string;
  /** 수금방법 코드 (S-034) — 고르지 않았으면 null */
  cltCd: string | null;
  /** 입금정보 코드 */
  cltBilCd: string;
  /** 입금계좌 코드 — 시안에 칸이 없어 받은 값을 그대로 돌려보낸다 */
  bankAcctCd: string | null;
  /** 계좌정보 (입금정보 옆 입력값) */
  bankAcctNm: string;
  /** 할인율 — 입력 그대로의 문자열 (소수 셋째 자리까지) */
  cltDcRt: string;
  lossFlg: boolean;
  bilRmk: string;
  items: DraftItem[];
};

/* ---------- 금액 계산 — 소수 셋째 자리를 정수(천분의 1)로 다뤄 부동소수점 오차를 막는다 ---------- */

const MILLI = BigInt(1000);

const toMilli = (value: number | string): bigint => {
  const text = (typeof value === "number" ? value.toFixed(3) : value.trim()) || "0";
  const [whole, fraction = ""] = text.split(".");
  return BigInt(whole || "0") * MILLI + BigInt(`${fraction}000`.slice(0, 3));
};

const fromMilli = (milli: bigint) => Number(milli) / 1000;

/** 수주 한 줄의 할인액 — ROUND(수금액 × 할인율 / 100, 3) (노션 8-2) */
export const discountOf = (amount: number, rate: string) => {
  if (!isValidRate(rate)) return 0;
  // 천분의 1 둘을 곱하면 백만분의 1 → 천분의 1 로 내리고 100 으로 나눈다 (반올림)
  const product = toMilli(amount) * toMilli(rate);
  const divisor = BigInt(100_000);
  return fromMilli((product + divisor / BigInt(2)) / divisor);
};

/** 총수금액 — 하단 수금액의 합 (읽기 전용) */
export const draftTotal = (draft: Pick<CollectionDraft, "items">) =>
  fromMilli(draft.items.reduce((sum, item) => sum + toMilli(item.amount), BigInt(0)));

/** 총할인액 — 하단 할인액의 합 (읽기 전용) */
export const draftDiscount = (draft: Pick<CollectionDraft, "items" | "cltDcRt">) =>
  fromMilli(
    draft.items.reduce(
      (sum, item) => sum + toMilli(discountOf(item.amount, draft.cltDcRt)),
      BigInt(0),
    ),
  );

/** 할인율 — 0~100, 소수 셋째 자리까지 (빈칸은 0) */
export const isValidRate = (rate: string) => {
  const text = rate.trim();
  if (!text) return true;
  if (!/^\d{1,3}(\.\d{1,3})?$/.test(text)) return false;
  return Number(text) <= 100;
};

/* ---------- 만들기 ---------- */

const toItem = (order: CltBilMstItem): DraftItem => ({
  slRlseNo: order.slRlseNo ?? "",
  orderAmount: toNumber(order.slAmt),
  collected: toNumber(order.cltAmt),
  balance: toNumber(order.rmnAmt),
  limit: toNumber(order.rmnAmt),
  amount: 0,
  remark: "",
});

/** 수주 목록에서 고른 수주로 새 수금 — 수금번호는 저장할 때 서버가 매긴다 */
export const newDraft = (
  orders: CltBilMstItem[],
  date: string,
  manager: string,
): CollectionDraft => ({
  cltBilNo: null,
  areaCd: COLLECTION_AREA_CD,
  cltBilDt: date,
  coNo: orders[0]?.coNo ?? "",
  coNm: orders[0]?.coNm ?? "",
  cltUsrNm: manager,
  cltCd: null,
  cltBilCd: "",
  bankAcctCd: null,
  bankAcctNm: "",
  cltDcRt: "0",
  lossFlg: false,
  bilRmk: "",
  items: orders.map(toItem),
});

/** 같은 새 수금에 수주를 더한다 — 이미 있는 수주는 다시 넣지 않는다 (노션 5-4) */
export const appendOrders = (
  draft: CollectionDraft,
  orders: CltBilMstItem[],
): CollectionDraft => {
  const have = new Set(draft.items.map((item) => item.slRlseNo));
  const added = orders.filter((o) => o.slRlseNo && !have.has(o.slRlseNo));
  return { ...draft, items: [...draft.items, ...added.map(toItem)] };
};

/** 수금 상세 → 폼 */
export const fromDetail = (detail: CltBilDetail): CollectionDraft => ({
  cltBilNo: detail.cltBilNo,
  version: detail.version,
  areaCd: detail.areaCd ?? COLLECTION_AREA_CD,
  cltBilDt: detail.cltBilDt ?? "",
  coNo: detail.coNo ?? "",
  coNm: detail.coNm ?? "",
  cltUsrNm: detail.cltUsrNm ?? "",
  cltCd: detail.cltCd,
  cltBilCd: detail.cltBilCd ?? "",
  bankAcctCd: detail.bankAcctCd,
  bankAcctNm: detail.bankAcctNm ?? "",
  // 서버는 "10.000" 처럼 준다 — 입력 칸에는 뒤의 0 을 뗀 값
  cltDcRt: detail.cltDcRt ? String(toNumber(detail.cltDcRt)) : "0",
  lossFlg: detail.lossFlg === "Y",
  bilRmk: detail.bilRmk ?? "",
  items: detail.details.map((item) => ({
    slRlseNo: item.slRlseNo ?? "",
    orderAmount: toNumber(item.slAmt),
    collected: toNumber(item.totalCltAmt),
    balance: toNumber(item.rmnAmt),
    limit: toNumber(item.maxEditAmt),
    amount: toNumber(item.cltAmt),
    remark: item.cltRmk ?? "",
  })),
});

/* ---------- 표 · 저장 ---------- */

/** 수주별 수금내역 한 줄 */
export type AllocationRow = DraftItem & { discount: number };

export const toAllocationRows = (draft: CollectionDraft): AllocationRow[] =>
  draft.items.map((item) => ({
    ...item,
    discount: discountOf(item.amount, draft.cltDcRt),
  }));

/** 저장 전 확인 — 문제가 있으면 안내 문구, 없으면 null (최종 검증은 서버) */
export const validateDraft = (draft: CollectionDraft): string | null => {
  if (!draft.cltBilDt) return "수금일자를 입력해 주세요.";
  if (!draft.items.length) return "수금할 수주를 추가해 주세요.";
  if (!isValidRate(draft.cltDcRt)) {
    return "할인율은 0~100 사이로, 소수 셋째 자리까지 입력해 주세요.";
  }
  const empty = draft.items.find((item) => !(item.amount > 0));
  if (empty) return `수금액을 입력해 주세요. (${empty.slRlseNo})`;
  const over = draft.items.find(
    (item) =>
      toMilli(item.amount) + toMilli(discountOf(item.amount, draft.cltDcRt)) >
      toMilli(item.limit),
  );
  if (over) {
    return `수금액과 할인액의 합이 정리 가능한 금액을 넘습니다. (${over.slRlseNo})`;
  }
  return null;
};

const rateText = (rate: string) => (rate.trim() ? String(Number(rate)) : "0");

const details = (draft: CollectionDraft) =>
  draft.items.map((item) => ({
    slRlseNo: item.slRlseNo,
    cltAmt: item.amount,
    cltRmk: item.remark || null,
  }));

export const toInsertRequest = (draft: CollectionDraft): CltBilInsertRequest => ({
  areaCd: draft.areaCd,
  cltBilDt: draft.cltBilDt,
  cltCoCd: draft.coNo,
  cltCd: draft.cltCd,
  cltBilCd: draft.cltBilCd || null,
  cltDcRt: rateText(draft.cltDcRt),
  lossFlg: draft.lossFlg ? "Y" : "N",
  bankAcctCd: draft.bankAcctCd,
  bankAcctNm: draft.bankAcctNm || null,
  cltUsrNm: draft.cltUsrNm || null,
  bilRmk: draft.bilRmk || null,
  details: details(draft),
});

/**
 * 수정 — 화면에 있는 칸은 빈 문자열까지 그대로 보낸다 (null 은 서버가 "기존값 유지" 로
 * 읽는다, 노션 11). 화면에 없는 계좌코드는 받은 값을 그대로 돌려보낸다.
 * details 는 하단에 남은 전체 목록 — 빠진 수주는 서버가 지운다.
 */
export const toUpdateRequest = (draft: CollectionDraft): CltBilUpdateRequest => ({
  areaCd: draft.areaCd,
  cltBilNo: draft.cltBilNo ?? "",
  version: draft.version ?? 0,
  cltBilDt: draft.cltBilDt,
  cltCd: draft.cltCd,
  cltBilCd: draft.cltBilCd,
  cltDcRt: rateText(draft.cltDcRt),
  lossFlg: draft.lossFlg ? "Y" : "N",
  bankAcctCd: draft.bankAcctCd,
  bankAcctNm: draft.bankAcctNm,
  cltUsrNm: draft.cltUsrNm,
  bilRmk: draft.bilRmk,
  details: details(draft),
});
