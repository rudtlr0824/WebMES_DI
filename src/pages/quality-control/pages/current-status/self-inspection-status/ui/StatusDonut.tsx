import { PanelHeader } from "@/shared";
import { STATUS_COLOR, formatRate, type InspectionSummary } from "../model/stats";

const SIZE = 120;
const STROKE = 16;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

type Segment = { key: string; label: string; count: number; color: string };

/**
 * 검사 상태 — 시안 7380:116381 (420 × 240). 도넛은 위에서 시계 방향으로
 * 합격(검사완료 중 불량 아닌 것) · 진행중 · 미검사 · 불량 — 네 칸을 더하면 전체다.
 * 범례는 시안대로 검사완료 · 진행중 · 미검사 · 불량의 전체 대비 비율
 */
export const StatusDonut = ({ summary }: { summary: InspectionSummary }) => {
  const passed = Math.max(summary.completed - summary.defective, 0);
  const segments: Segment[] = [
    { key: "passed", label: "합격", count: passed, color: STATUS_COLOR.completed },
    { key: "inProgress", label: "진행중", count: summary.inProgress, color: STATUS_COLOR.inProgress },
    { key: "uninspected", label: "미검사", count: summary.uninspected, color: STATUS_COLOR.uninspectedRing },
    { key: "defective", label: "불량", count: summary.defective, color: STATUS_COLOR.defective },
  ];
  const sum = segments.reduce((acc, s) => acc + s.count, 0);
  let offset = 0;

  const legend = [
    { label: "검사완료", rate: summary.rate.completed, color: STATUS_COLOR.completed },
    { label: "진행중", rate: summary.rate.inProgress, color: STATUS_COLOR.inProgress },
    { label: "미검사", rate: summary.rate.uninspected, color: STATUS_COLOR.uninspectedRing },
    { label: "불량", rate: summary.rate.defective, color: STATUS_COLOR.defective },
  ];

  return (
    <section className="sis-panel panel--list sis-donut">
      <PanelHeader title="검사 상태" printable={false} />
      <div className="sis-donut__body">
        <div className="sis-donut__chart">
          <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label="검사 상태 비율">
            <circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke="#EDF1F5"
              strokeWidth={STROKE}
            />
            {sum > 0 &&
              segments
                .filter((s) => s.count > 0)
                .map((s) => {
                  const length = (s.count / sum) * CIRCUMFERENCE;
                  const dash = `${length} ${CIRCUMFERENCE - length}`;
                  const circle = (
                    <circle
                      key={s.key}
                      cx={SIZE / 2}
                      cy={SIZE / 2}
                      r={RADIUS}
                      fill="none"
                      stroke={s.color}
                      strokeWidth={STROKE}
                      strokeDasharray={dash}
                      strokeDashoffset={-offset}
                      transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
                    >
                      <title>{`${s.label} ${s.count}건`}</title>
                    </circle>
                  );
                  offset += length;
                  return circle;
                })}
          </svg>
          <div className="sis-donut__center">
            <span className="sis-donut__caption">전체</span>
            <span className="sis-donut__total">
              <strong>{summary.total}</strong>
              <span>건</span>
            </span>
          </div>
        </div>
        <ul className="sis-donut__legend">
          {legend.map((item) => (
            <li key={item.label}>
              <span className="sis-donut__legend-name">
                <i style={{ background: item.color }} />
                {item.label}
              </span>
              <strong style={{ color: item.color }}>{formatRate(item.rate)}</strong>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
