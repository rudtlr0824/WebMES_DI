import type { ComponentType, SVGProps } from "react";
import { PanelHeader } from "@/shared";
import { STATUS_COLOR, formatRate, type InspectionSummary } from "../model/stats";
import { CompletedIcon, FaultIcon, InProgressIcon, IncompleteIcon, ListIcon } from "./icons";

type StatusRowProps = {
  label: string;
  count: number;
  rate: number;
  color: string;
  /** 아이콘 동그라미 바탕 (상태색 20%) */
  tint: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
};

const StatusRow = ({ label, count, rate, color, tint, Icon }: StatusRowProps) => (
  <div className="sis-summary__row">
    <div className="sis-summary__name">
      <span className="sis-summary__icon" style={{ background: tint }}>
        <Icon />
      </span>
      <span className="sis-summary__label">{label}</span>
    </div>
    <span className="sis-summary__count">
      <strong>{count}</strong>
      <span>건</span>
    </span>
    <span className="sis-summary__bar" title={`${label} ${count}건 (${formatRate(rate)})`}>
      <span style={{ width: `${Math.min(rate, 100)}%`, background: color }} />
    </span>
    <span className="sis-summary__rate" style={{ color }}>
      {formatRate(rate)}
    </span>
  </div>
);

/** 전체 검사 — 시안 7380:116322 (420 × 240) */
export const SummaryPanel = ({ summary }: { summary: InspectionSummary }) => (
  <section className="sis-panel panel--list sis-summary">
    <PanelHeader title="전체 검사" printable={false} />
    <div className="sis-summary__body">
      <div className="sis-summary__total">
        <div className="sis-summary__name">
          <span className="sis-summary__icon sis-summary__icon--total">
            <ListIcon />
          </span>
          <span className="sis-summary__label sis-summary__label--strong">전체 검사</span>
        </div>
        <span className="sis-summary__total-count">
          <strong>{summary.total}</strong>
          <span>건</span>
        </span>
      </div>
      <StatusRow
        label="검사완료"
        count={summary.completed}
        rate={summary.rate.completed}
        color={STATUS_COLOR.completed}
        tint="rgba(16, 196, 105, 0.2)"
        Icon={CompletedIcon}
      />
      <StatusRow
        label="진행중"
        count={summary.inProgress}
        rate={summary.rate.inProgress}
        color={STATUS_COLOR.inProgress}
        tint="rgba(249, 200, 81, 0.2)"
        Icon={InProgressIcon}
      />
      <StatusRow
        label="미검사"
        count={summary.uninspected}
        rate={summary.rate.uninspected}
        color={STATUS_COLOR.uninspected}
        tint="#F0F0F0"
        Icon={IncompleteIcon}
      />
      <div className="sis-summary__defect">
        <div className="sis-summary__name">
          <span className="sis-summary__icon sis-summary__icon--defect">
            <FaultIcon />
          </span>
          <span className="sis-summary__label">불량</span>
          <span className="sis-summary__defect-count">{summary.defective}건</span>
        </div>
        <span className="sis-summary__defect-rate">
          전체 대비 {formatRate(summary.rate.defective)}
        </span>
      </div>
    </div>
  </section>
);
