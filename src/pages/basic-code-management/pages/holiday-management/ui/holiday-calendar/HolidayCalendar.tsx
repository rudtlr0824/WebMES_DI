import Calendar from "devextreme-react/calendar";
import { PanelHeader } from "@/shared";
import "./styles.scss";
import dayjs from "dayjs";

type Props = {
  year: number;
  holidaySet: Set<string>;
  selectedDate: string | null;
  onToggleDate: (date: string) => void;
  onYearChange: (year: number) => void;
};

const fmt = (d: Date) => dayjs(d).format("YYYY-MM-DD");

export const HolidayCalendar = ({
  year,
  holidaySet,
  selectedDate,
  onToggleDate,
  onYearChange,
}: Props) => {

  return (
    <section className="holiday-calendar-panel panel">
      {/* 시안 [1108] 6128:58893 — 공통 리스트 헤더 (32 · 캘린더 + 인쇄) */}
      <PanelHeader title="캘린더" />
      <div className="holiday-calendar">
      <div className="holiday-calendar__header">
        <button
          className="holiday-calendar__header-btn"
          onClick={() => onYearChange(year - 1)}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="7"
            height="12"
            viewBox="0 0 7 12"
            fill="none"
          >
            <path
              d="M6.08333 0.75L0.75 5.75L6.08333 10.75"
              stroke="#414956"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <h4 className="holiday-calendar__header-title">{year}년</h4>
        <button
          className="holiday-calendar__header-btn"
          onClick={() => onYearChange(year + 1)}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="7"
            height="12"
            viewBox="0 0 7 12"
            fill="none"
          >
            <path
              d="M0.748698 10.75L6.08203 5.75L0.748698 0.75"
              stroke="#414956"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
      <div className="year-calendar-wrapper">
        <div className="year-calendar-inner-wrapper">
          <div className="year-calendar">
            {Array.from({ length: 12 }).map((_, index) => {
              const monthStart = new Date(year, index, 1);
              const monthEnd = new Date(year, index + 1, 0);

              return (
                <div key={index} className="month-card">
                  <div className="month-card__title">
                    {year}년 {index + 1}월
                  </div>
                  <Calendar
                    key={`${year}-${index}`}
                    defaultValue={monthStart}
                    min={monthStart}
                    max={monthEnd}
                    zoomLevel="month"
                    showTodayButton={false}
                    showWeekNumbers={false}
                    width="100%"
                    onValueChanged={(e) => {
                      if (e.value) onToggleDate(fmt(new Date(e.value as Date)));
                    }}
                    cellRender={(cell: { date?: Date; text?: string }) => {
                      const text = cell?.text ?? "";
                      if (!cell?.date) return <span>{text}</span>;
                      const key = fmt(cell.date);
                      const inMonth = cell.date.getMonth() === index;
                      const isHoliday = inMonth && holidaySet.has(key);
                      const isSelected = inMonth && selectedDate === key;
                      const cls = [
                        "holiday-cell",
                        isHoliday ? "holiday-cell--off" : "",
                        isSelected ? "holiday-cell--selected" : "",
                      ]
                        .filter(Boolean)
                        .join(" ");
                      return <span className={cls}>{text}</span>;
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
      </div>
    </section>
  );
};
