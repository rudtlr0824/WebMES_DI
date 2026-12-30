import { useState } from "react";
import { display } from "./model";

export type Series = {
  label: string; low: number; high: number; center: number;
  lcl: number | null; ucl: number | null;
  points: {x: string; y: number}[];
};

export function ControlChart({ series }: {series: Series[]}) {
  const [choice, choose] = useState(0);
  const s = series[choice] ?? series[0];
  if (!s) return null;
  const max = Math.max(s.high, s.ucl ?? s.high, ...s.points.map((p) => p.y));
  const min = Math.min(s.low, s.lcl ?? s.low, ...s.points.map((p) => p.y));
  const y = (v: number) => 134 - 114 * (v-min)/(max-min);
  const x = (i: number) => 80 + 794 * (s.points.length === 1 ? 0.5 : i/(s.points.length - 1));
  const lines = [
    { label: "규격 상한", value: s.high, color: "#ae5822" },
    { label: "규격 하한", value: s.low, color: "#ae5822" },
    { label: "관리 상한", value: s.ucl, color: "#b44965" },
    { label: "관리 하한", value: s.lcl, color: "#b44965" },
    { label: "평균", value: s.center, color: "#20806b" },
  ];
  return <figure className="di-control">
    <figcaption><strong>개별값 관리도</strong>
      <select aria-label="관리도 대상" value={choice} onChange={(e) => choose(Number(e.target.value))}>
        {series.map((a, i) => <option key={i} value={i}>{a.label}</option>)}
      </select>
      <span>최근 60개 이내 · 관리한계는 이동범위 기준</span>
    </figcaption>
    <svg viewBox="0 0 950 162" role="img" aria-label={s.label + " 개별값 관리도"}>
      {lines.map(({label, value, color}) => value == null ? null :
        <line key={label} x1={72} x2={885} y1={y(value)} y2={y(value)}
          stroke={color} strokeDasharray={label === "평균" ? "" : "6 4"} />)}
      <text x="65" y="24" textAnchor="end">{display(max)}</text>
      <text x="65" y="138" textAnchor="end">{display(min)}</text>
      <polyline points={s.points.map((p, i) => x(i) + "," + y(p.y)).join(" ")}
        stroke="#1069b4" fill="none" strokeWidth={2}/>
      {s.points.map((p, i) => {
        const out = p.y < s.low || p.y > s.high;
        const signal = (s.lcl != null && p.y < s.lcl) || (s.ucl != null && p.y > s.ucl);
        return <circle key={i} cx={x(i)} cy={y(p.y)} r={4} fill={out || signal ? "#b72e32" : "#1069b4"}>
          <title>{p.x.replace("T"," ")}　{p.y}{out ? " 규격 이탈" : signal ? " 관리한계 이탈" : ""}</title>
        </circle>;
      })}
      <text x="72" y="157">{s.points[0].x.replace("T"," ")}</text>
      <text x="885" y="157" textAnchor="end">{s.points.at(-1)?.x.replace("T"," ")}</text>
    </svg>
    <div>{lines.map((line) => <span key={line.label} style={{color:line.color}}>
      {line.label} {display(line.value)}
    </span>)}</div>
  </figure>;
}
