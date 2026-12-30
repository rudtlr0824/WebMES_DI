import { formatNumber } from "@/shared/utils";
import type { StatusSummaryView } from "../model/rows";

type Card = {
  title: string;
  value: number;
  /** 금액은 `원`, 거래처 수는 단위 없이 */
  unit: string;
  tone: "default" | "collected" | "balance";
};

const toCards = (summary: StatusSummaryView): Card[] => [
  { title: "전월잔액", value: summary.prevBalance, unit: "원", tone: "default" },
  { title: "당기매출", value: summary.sales, unit: "원", tone: "default" },
  { title: "당기수금", value: summary.collected, unit: "원", tone: "collected" },
  { title: "당기할인", value: summary.discount, unit: "원", tone: "default" },
  { title: "잔액", value: summary.balance, unit: "원", tone: "balance" },
  { title: "거래처 수", value: summary.customerCount, unit: "", tone: "default" },
];

const EMPTY: StatusSummaryView = {
  prevBalance: 0,
  sales: 0,
  collected: 0,
  discount: 0,
  balance: 0,
  customerCount: 0,
};

/**
 * 위 카드 6장 — 시안 7321:83319 (2026-10-21) 의 카드 모양 그대로, 내용은 개발명세서
 * ② Summary KPI (`/sal/clt/status/summary`): 전월잔액 · 당기매출 · 당기수금 · 당기할인 ·
 * 잔액 · 거래처 수. 높이 84, 사이 8, 안쪽 좌우 24, 제목 Medium 18 #414956 ↔ 값 Bold 26.
 * 값 색은 시안대로 수금 #0075FF · 잔액 #FF5B5B, 나머지 #111. 음수도 서버 값 그대로 보인다.
 */
export const SummaryCards = ({ summary }: { summary: StatusSummaryView | null }) => (
  <div className="collection-summary">
    {toCards(summary ?? EMPTY).map((card) => (
      <section key={card.title} className="collection-summary__card">
        <h5 className="collection-summary__title">{card.title}</h5>
        <p className={`collection-summary__value collection-summary__value--${card.tone}`}>
          {formatNumber(card.value, "amount")}
          {card.unit}
        </p>
      </section>
    ))}
  </div>
);
