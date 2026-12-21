import dayjs from "dayjs";
import { EMPTY_DASHBOARD } from "./empty";
import type { BarChartData, HomeDashboard } from "./types";

/**
 * 대시보드 API 가 나오기 전까지 보여 주는 예시 값 — 시안 7400:146779 의 숫자 그대로다
 * (2026-10-26 openapi 에도 대시보드 API 가 없다). 날짜 축만 고른 기준일자에 맞춘다:
 * 수주/출하 추이는 기준월까지 9 개월, 일자별 차트는 기준일까지 8 일.
 * API 가 생기면 이 파일을 지우고 응답을 HomeDashboard 로 바꿔 넣는다.
 */
const SALES_ORDER = [135, 190, 112, 190, 42, 136, 68, 150, 44];
const SALES_SHIPMENT = [195, 120, 120, 120, 132, 80, 66, 50, 120];
const PLAN = [5000, 5000, 4900, 5000, 6100, 5300, 6200, 6100];
const RESULT = [4200, 4200, 3700, 4300, 5500, 4500, 5900, 4700];
const DELAY = [12, 15, 8, 19, 14, 10, 17, 13];
/** 치수 · 외관 · 기능 · 기타 */
const DEFECTS = [12, 10, 8, 6];

/** 기준일까지 거꾸로 `count` 칸 — 오래된 것부터 */
const lastUnits = (date: string, count: number, unit: "month" | "day", format: string) =>
  Array.from({ length: count }, (_, i) =>
    dayjs(date)
      .subtract(count - 1 - i, unit)
      .format(format),
  );

const withValues = (base: BarChartData, categories: string[], values: number[][]) => ({
  categories,
  series: base.series.map((s, i) => ({ ...s, values: values[i] })),
});

export const createMockDashboard = (date: string): HomeDashboard => {
  const days = lastUnits(date, 8, "day", "MM/DD");
  return {
    order: {
      amount: 125000000,
      count: 12,
      rate: 12.1,
      change: { count: 1, amount: 12000000 },
    },
    shipment: {
      amount: 98000000,
      count: 8,
      rate: -12.1,
      change: { count: 1, amount: -1000000 },
    },
    production: { quantity: 6240, rate: 92.5 },
    stock: { itemCount: 1250, normal: 910, short: 140, excess: 200 },
    salesTrend: withValues(
      EMPTY_DASHBOARD.salesTrend,
      lastUnits(date, 9, "month", "M월"),
      [SALES_ORDER, SALES_SHIPMENT],
    ),
    productionPlan: withValues(EMPTY_DASHBOARD.productionPlan, days, [PLAN, RESULT]),
    deliveryDelay: withValues(EMPTY_DASHBOARD.deliveryDelay, days, [DELAY]),
    quality: {
      total: 1724,
      defectRate: 2.1,
      defectCount: 36,
      // 시안은 네 유형 모두 12건(합 48)인데 가운데는 36건이다 — 합이 36 이 되게 나눈다
      slices: EMPTY_DASHBOARD.quality.slices.map((s, i) => ({ ...s, count: DEFECTS[i] })),
    },
    alerts: [
      { id: "1", type: "납기지연", message: "SR261007-002  납기 3일 지연", time: "12:05" },
      { id: "2", type: "재고부족", message: "SR261007-002  납기 3일 지연", time: "12:05" },
      { id: "3", type: "설비이상", message: "SR261007-002  납기 3일 지연", time: "12:05" },
      { id: "4", type: "작업지시", message: "SR261007-002  납기 3일 지연", time: "12:05" },
    ],
  };
};
