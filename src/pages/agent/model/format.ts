import dayjs from "dayjs";

const WEEKDAYS = [
  "일요일",
  "월요일",
  "화요일",
  "수요일",
  "목요일",
  "금요일",
  "토요일",
];

/** 대화 맨 위 시각 — 시안 7204:74098 `목요일 08:43` */
export const formatDayTime = (iso: string) => {
  const d = dayjs(iso);
  return `${WEEKDAYS[d.day()]} ${d.format("HH:mm")}`;
};

/** 최근 기록의 시각 — 오늘이면 `08:43`, 아니면 `10/15 08:43` (시안 7204:74329) */
export const formatHistoryTime = (iso: string, now = dayjs()) => {
  const d = dayjs(iso);
  return d.isSame(now, "day") ? d.format("HH:mm") : d.format("MM/DD HH:mm");
};
