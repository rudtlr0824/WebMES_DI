import dayjs from "dayjs";
import { PanelHeader } from "@/shared";
import { STATUS_COLOR, type MonthBar } from "../model/stats";

/** 막대가 차지하는 높이 — 시안 기준선 12 · 62 · 112 사이 100 */
const PLOT_HEIGHT = 100;

const LEGEND = [
  { label: "검사완료", color: STATUS_COLOR.completed },
  { label: "진행중", color: STATUS_COLOR.inProgress },
  { label: "미검사", color: STATUS_COLOR.uninspected },
];

/**
 * 월별 검사 현황 — 시안 7380:116414. 달마다 위에서부터 미검사 · 진행중 · 검사완료를 쌓고,
 * 막대 위에 전체 건수, 아래 줄에 불량 건수. 이번 달은 파란 글씨로 표시한다.
 * 가장 많은 달이 100 높이를 쓴다
 */
export const MonthlyBars = ({ months }: { months: MonthBar[] }) => {
  const max = Math.max(1, ...months.map((m) => m.total));
  const currentMonth = dayjs().format("YYYY-MM");

  return (
    <section className="sis-panel panel--list sis-monthly">
      <PanelHeader title="월별 검사 현황" printable={false}>
        <span className="sis-monthly__unit">단위: 건</span>
      </PanelHeader>
      <div className="sis-monthly__body">
        <ul className="sis-monthly__legend">
          {LEGEND.map((item) => (
            <li key={item.label}>
              <i style={{ background: item.color }} />
              {item.label}
            </li>
          ))}
        </ul>
        {months.length === 0 ? (
          <div className="sis-monthly__empty">조회된 데이터가 없습니다.</div>
        ) : (
          <>
            <div className="sis-monthly__plot">
              <span className="sis-monthly__grid" style={{ top: 12 }} />
              <span className="sis-monthly__grid" style={{ top: 62 }} />
              <span className="sis-monthly__grid" style={{ top: 112 }} />
              {months.map((m) => {
                const height = (m.total / max) * PLOT_HEIGHT;
                const isCurrent = m.month === currentMonth;
                const part = (count: number) => (m.total > 0 ? (count / m.total) * height : 0);
                return (
                  <div
                    key={m.month}
                    className={`sis-monthly__col${isCurrent ? " is-current" : ""}`}
                    title={`${m.month} 전체 ${m.total}건 · 검사완료 ${m.completed} · 진행중 ${m.inProgress} · 미검사 ${m.uninspected} · 불량 ${m.defective}`}
                  >
                    <span className="sis-monthly__value" style={{ bottom: 20 + height + 2 }}>
                      {m.total}
                    </span>
                    <span className="sis-monthly__bar" style={{ height }}>
                      <span style={{ height: part(m.uninspected), background: STATUS_COLOR.uninspected }} />
                      <span style={{ height: part(m.inProgress), background: STATUS_COLOR.inProgress }} />
                      <span style={{ height: part(m.completed), background: STATUS_COLOR.completed }} />
                    </span>
                    <span className="sis-monthly__month">{m.month}</span>
                  </div>
                );
              })}
            </div>
            <div className="sis-monthly__defects">
              {months.map((m) => (
                <span key={m.month}>불량 {m.defective}건</span>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
};
