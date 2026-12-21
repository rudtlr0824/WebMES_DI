import { useLayoutEffect, useRef, useState } from "react";
import { formatNumber } from "@/shared/utils/display-number";
import type { BarChartData } from "../model/types";

/** 값이 없을 때 그리는 눈금 칸 수 */
const EMPTY_TICK_COUNT = 5;
/** 눈금 칸 수는 3 ~ 6 중 맨 위 눈금이 최댓값에 가장 가까운 것 — 시안 0 · 50 · … · 200 */
const TICK_COUNTS = [6, 5, 4, 3, 2, 1];
const PREFERRED_MIN_TICKS = 3;
/** 눈금 글자(12 · 줄 16)가 겹치지 않는 최소 칸 높이 — 낮은 화면에서는 칸 수를 줄인다 */
const MIN_TICK_GAP = 20;
/** 눈금선은 위 · 아래 8 안쪽에 있다 */
const GRID_INSET = 16;

/** 한 칸 크기를 1 · 2 · 2.5 · 5 × 10ⁿ 로 맞춘다 (눈금이 깔끔한 수가 되게) */
const niceStep = (raw: number) => {
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const normalized = raw / magnitude;
  const factor = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10;
  return factor * magnitude;
};

const toScale = (max: number, maxTicks: number) => {
  if (max <= 0) return { step: 1, count: Math.min(EMPTY_TICK_COUNT, maxTicks) };
  const counts = TICK_COUNTS.filter(
    (count) => count <= maxTicks && count >= Math.min(PREFERRED_MIN_TICKS, maxTicks),
  );
  return counts
    .map((count) => ({ step: niceStep(max / count), count }))
    .reduce((best, next) => (next.step * next.count < best.step * best.count ? next : best));
};

/** 그래프 칸 높이에 들어가는 눈금 칸 수 (재기 전에는 시안대로 최대 6) */
const usePlotTickLimit = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setHeight(entry.contentRect.height));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const limit = height > 0 ? Math.floor((height - GRID_INSET) / MIN_TICK_GAP) : TICK_COUNTS[0];
  return { ref, maxTicks: Math.min(Math.max(limit, 1), TICK_COUNTS[0]) };
};

type BarChartProps = BarChartData & {
  /** 왼쪽 위 단위 — `백만원` · `개` · `건` */
  unit: string;
};

/**
 * 시안 7400:147005 · 7400:147137 · 7400:147258 의 막대 차트 — 왼쪽 위 단위, 오른쪽 위 범례,
 * 눈금선은 #D6D6D6 점선(바닥만 실선). 한 칸에 계열 막대가 나란히 선다.
 * 값이 없으면 눈금선만 두고 가운데에 안내 문구를 보인다.
 */
export const BarChart = ({ unit, categories, series }: BarChartProps) => {
  const [hovered, setHovered] = useState<number | null>(null);
  const { ref: plotRef, maxTicks } = usePlotTickLimit();
  const max = Math.max(0, ...series.flatMap((s) => s.values.map((v) => v ?? 0)));
  const hasData = categories.length > 0;
  const { step, count } = toScale(max, maxTicks);
  const top = step * count;
  const ticks = Array.from({ length: count + 1 }, (_, i) => top - step * i);

  return (
    <div className="home-chart">
      <div className="home-chart__legend">
        <span className="home-chart__unit">{unit}</span>
        <ul className="home-chart__legend-items">
          {series.map((s) => (
            <li key={s.key} className="home-chart__legend-item">
              <i className="home-chart__swatch" style={{ background: s.color }} aria-hidden />
              {s.label}
            </li>
          ))}
        </ul>
      </div>
      <div className="home-chart__body">
        <div className="home-chart__y" aria-hidden>
          {ticks.map((tick) => (
            <span key={tick}>{hasData ? formatNumber(tick, "quantity") : ""}</span>
          ))}
        </div>
        <div ref={plotRef} className="home-chart__plot">
          <div className="home-chart__grid" aria-hidden>
            {ticks.map((tick) => (
              <span key={tick} className="home-chart__grid-line" />
            ))}
          </div>
          {hasData ? (
            <div className="home-chart__slots">
              {categories.map((category, index) => (
                <div
                  key={category}
                  className="home-chart__slot"
                  onMouseEnter={() => setHovered(index)}
                  onMouseLeave={() => setHovered(null)}
                >
                  <div className="home-chart__group">
                    {series.map((s) => (
                      <span
                        key={s.key}
                        className="home-chart__bar"
                        style={{
                          height: `${((s.values[index] ?? 0) / top) * 100}%`,
                          background: s.color,
                        }}
                      />
                    ))}
                  </div>
                  {hovered === index && (
                    <div className="home-chart__tooltip" role="tooltip">
                      <p className="home-chart__tooltip-title">{category}</p>
                      {series.map((s) => (
                        <p key={s.key} className="home-chart__tooltip-row">
                          <i className="home-chart__swatch" style={{ background: s.color }} aria-hidden />
                          <span>{s.label}</span>
                          <b>{s.values[index] === null ? "-" : formatNumber(s.values[index], "quantity")}</b>
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="home-chart__empty">데이터가 없습니다</p>
          )}
        </div>
        <div className="home-chart__x">
          {categories.map((category) => (
            <span key={category}>{category}</span>
          ))}
        </div>
      </div>
    </div>
  );
};
