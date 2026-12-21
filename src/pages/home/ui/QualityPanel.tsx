import { PanelHeader } from "@/shared";
import { formatNumber } from "@/shared/utils/display-number";
import type { QualitySummary } from "../model/types";

/** 도넛 200 — 바깥 반지름 100 · 안쪽 70 (시안 Pie-01 조각) */
const SIZE = 200;
const CENTER = SIZE / 2;
const OUTER = 100;
const INNER = 70;

/** 12시에서 시계 방향으로 `turn` (0 ~ 1) 만큼 간 자리 */
const point = (turn: number, radius: number) => {
  const angle = turn * 2 * Math.PI;
  return `${CENTER + radius * Math.sin(angle)} ${CENTER - radius * Math.cos(angle)}`;
};

/**
 * 조각 하나 — 바깥 호 · 안쪽 호로 닫은 면. 원 테두리 점선(dasharray)으로 그리면
 * 시작점(12시)에서 마지막 조각 끝이 비스듬히 겹쳐 보였다
 */
const slicePath = (from: number, to: number) => {
  const large = to - from > 0.5 ? 1 : 0;
  return [
    `M ${point(from, OUTER)}`,
    `A ${OUTER} ${OUTER} 0 ${large} 1 ${point(to, OUTER)}`,
    `L ${point(to, INNER)}`,
    `A ${INNER} ${INNER} 0 ${large} 0 ${point(from, INNER)}`,
    "Z",
  ].join(" ");
};

const RING_RADIUS = (OUTER + INNER) / 2;
const RING_WIDTH = OUTER - INNER;

const countText = (value: number | null) =>
  value === null ? "-건" : `${formatNumber(value, "quantity")}건`;

/**
 * 시안 7400:147336 품질 현황 — 왼쪽 `전체 N건` + 불량유형 도넛(가운데 불량률 · 불량 건수),
 * 오른쪽 유형별 건수. 조각은 12시부터 시계 방향.
 */
export const QualityPanel = ({ quality }: { quality: QualitySummary }) => {
  const sum = quality.slices.reduce((acc, s) => acc + (s.count ?? 0), 0);
  // 한 유형이 전부면 조각 대신 고리 하나로 그린다 (시작 · 끝이 같은 호는 그려지지 않는다)
  const full = sum > 0 ? quality.slices.find((s) => s.count === sum) : undefined;
  let offset = 0;

  return (
    <section className="panel panel--list home-quality">
      <PanelHeader title="품질 현황" printable={false} />
      <div className="home-quality__body">
        <div className="home-quality__chart">
          <div className="home-quality__total">
            <span className="home-quality__total-label">
              <i className="home-quality__dot home-quality__dot--total" aria-hidden />
              전체
            </span>
            <span className="home-quality__total-count">{countText(quality.total)}</span>
          </div>
          <div className="home-quality__donut">
            <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden>
              {/* 값이 없으면 빈 고리 */}
              {(sum === 0 || full) && (
                <circle
                  cx={CENTER}
                  cy={CENTER}
                  r={RING_RADIUS}
                  fill="none"
                  stroke={full?.color ?? "#f1f4f9"}
                  strokeWidth={RING_WIDTH}
                >
                  {full && <title>{`${full.label} ${countText(full.count)}`}</title>}
                </circle>
              )}
              {sum > 0 &&
                !full &&
                quality.slices.map((s) => {
                  const from = offset;
                  offset += (s.count ?? 0) / sum;
                  if (!s.count) return null;
                  return (
                    <path key={s.key} d={slicePath(from, offset)} fill={s.color}>
                      <title>{`${s.label} ${countText(s.count)}`}</title>
                    </path>
                  );
                })}
            </svg>
            <div className="home-quality__center">
              <span className="home-quality__center-label">불량률</span>
              <strong className="home-quality__rate">
                {quality.defectRate === null ? "-" : `${quality.defectRate.toFixed(1)}%`}
              </strong>
              <span className="home-quality__center-label">{countText(quality.defectCount)}</span>
            </div>
          </div>
        </div>
        <ul className="home-quality__legend">
          {quality.slices.map((s) => (
            <li key={s.key} className="home-quality__legend-item">
              <span className="home-quality__legend-label">
                <i className="home-quality__dot" style={{ background: s.color }} aria-hidden />
                {s.label}
              </span>
              <b className="home-quality__legend-value">{countText(s.count)}</b>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
