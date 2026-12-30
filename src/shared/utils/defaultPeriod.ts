import dayjs from "dayjs";

/** 대일전자 조회 기간. 월말에는 해당 월의 마지막 날짜로 맞춘다. */
export function defaultPeriod(today = dayjs()) {
  return {
    start: today.subtract(2, "month").format("YYYY-MM-DD"),
    end: today.format("YYYY-MM-DD"),
  };
}
