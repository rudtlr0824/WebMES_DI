import type { ReactNode } from "react";
import { PanelHeader } from "@/shared";
import { formatNumber } from "@/shared/utils/display-number";
import type { ProductionKpi, SalesKpi, StockKpi } from "../model/types";
import arrowUp from "../assets/arrow-up-12.svg";
import arrowDown from "../assets/arrow-down-12.svg";

const EMPTY = "-";

const amountText = (value: number | null) =>
  value === null ? EMPTY : formatNumber(value, "amount");

const quantityText = (value: number | null) =>
  value === null ? EMPTY : formatNumber(value, "quantity");

/** `+12.1%` · `-12.1%` — 값이 없으면 `-` */
const rateText = (rate: number | null, signed = true) => {
  if (rate === null) return EMPTY;
  const sign = signed && rate > 0 ? "+" : "";
  return `${sign}${rate.toFixed(1)}%`;
};

/** 증감 배지 색 — 증가 빨강 · 감소 파랑 (시안 수주 +12.1% · 출하 -12.1%) */
const rateTone = (rate: number | null) =>
  rate === null || rate === 0 ? "neutral" : rate > 0 ? "up" : "down";

const KpiCard = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="panel panel--list home-kpi">
    <PanelHeader title={title} printable={false} />
    <div className="home-kpi__body">{children}</div>
  </section>
);

type KpiValueProps = {
  label: string;
  badge?: ReactNode;
  value: string;
  unit: string;
  tone: "order" | "shipment" | "plain";
};

const KpiValue = ({ label, badge, value, unit, tone }: KpiValueProps) => (
  <div className="home-kpi__main">
    <div className="home-kpi__label-row">
      <span className="home-kpi__label">{label}</span>
      {badge}
    </div>
    <div className="home-kpi__value-row">
      <strong className={`home-kpi__value home-kpi__value--${tone}`}>{value}</strong>
      <span className="home-kpi__unit">{unit}</span>
    </div>
  </div>
);

const RateBadge = ({ rate, signed = true }: { rate: number | null; signed?: boolean }) => (
  <span className={`home-kpi__badge home-kpi__badge--${rateTone(signed ? rate : null)}`}>
    {rateText(rate, signed)}
  </span>
);

/** 전일 대비 한 항목 — `출하 1건 증가 ↑` (굵은 값 + 증가/감소 + 화살표) */
const Change = ({ value, format }: { value: number; format: (abs: number) => string }) => (
  <span className="home-kpi__change">
    <span>
      <b>{format(Math.abs(value))}</b> {value === 0 ? "변동 없음" : value > 0 ? "증가" : "감소"}
    </span>
    {value !== 0 && (
      <img src={value > 0 ? arrowUp : arrowDown} alt="" width={12} height={12} />
    )}
  </span>
);

const SalesCard = ({
  title,
  kpi,
  tone,
}: {
  title: "수주" | "출하";
  kpi: SalesKpi;
  tone: "order" | "shipment";
}) => {
  const { count, amount } = kpi.change;
  return (
    <KpiCard title={title}>
      <KpiValue
        label={`${title}금액`}
        badge={<RateBadge rate={kpi.rate} />}
        value={amountText(kpi.amount)}
        unit="원"
        tone={tone}
      />
      <div className="home-kpi__pills">
        <span className="home-kpi__pill">
          {title}건수
          <b className="home-kpi__pill-count">{kpi.count === null ? EMPTY : `${kpi.count}건`}</b>
        </span>
        <span className="home-kpi__pill home-kpi__pill--change">
          전일 대비
          {count === null && amount === null ? (
            <b>{EMPTY}</b>
          ) : (
            <>
              {count !== null && (
                <Change value={count} format={(n) => `${title} ${formatNumber(n, "quantity")}건`} />
              )}
              {count !== null && amount !== null && <i className="home-kpi__dot" aria-hidden />}
              {amount !== null && (
                <Change value={amount} format={(n) => `${formatNumber(n, "amount")}원`} />
              )}
            </>
          )}
        </span>
      </div>
    </KpiCard>
  );
};

export const OrderCard = ({ kpi }: { kpi: SalesKpi }) => (
  <SalesCard title="수주" kpi={kpi} tone="order" />
);

export const ShipmentCard = ({ kpi }: { kpi: SalesKpi }) => (
  <SalesCard title="출하" kpi={kpi} tone="shipment" />
);

/** 생산 — 달성률 막대는 시안 #97C5E4 (트랙 #F1F4F9) */
export const ProductionCard = ({ kpi }: { kpi: ProductionKpi }) => {
  const progress = Math.min(Math.max(kpi.rate ?? 0, 0), 100);
  return (
    <KpiCard title="생산">
      <KpiValue
        label="생산실적"
        badge={<RateBadge rate={kpi.rate} signed={false} />}
        value={quantityText(kpi.quantity)}
        unit="개"
        tone="plain"
      />
      <div className="home-kpi__progress">
        <div
          className="home-kpi__progress-track"
          role="progressbar"
          aria-label="계획 대비 달성률"
          aria-valuenow={kpi.rate ?? undefined}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          {progress > 0 && (
            <span className="home-kpi__progress-fill" style={{ width: `${progress}%` }} />
          )}
        </div>
        <span className="home-kpi__progress-text">{rateText(kpi.rate, false)}</span>
      </div>
    </KpiCard>
  );
};

export const StockCard = ({ kpi }: { kpi: StockKpi }) => (
  <KpiCard title="재고">
    <KpiValue label="현재 재고" value={quantityText(kpi.itemCount)} unit="품목" tone="plain" />
    <div className="home-kpi__pills">
      <span className="home-kpi__pill">
        정상<b className="home-kpi__pill-count home-kpi__pill-count--plain">{quantityText(kpi.normal)}</b>
      </span>
      <span className="home-kpi__pill">
        부족<b className="home-kpi__pill-count home-kpi__pill-count--short">{quantityText(kpi.short)}</b>
      </span>
      <span className="home-kpi__pill">
        과다<b className="home-kpi__pill-count">{quantityText(kpi.excess)}</b>
      </span>
    </div>
  </KpiCard>
);
