import type { ChartSeries, HomeDashboard, QualitySlice } from "./types";

/** 계열 색 — 시안 범례 그대로 */
const series = (key: string, label: string, color: string): ChartSeries => ({
  key,
  label,
  color,
  values: [],
});

const slice = (key: string, label: string, color: string): QualitySlice => ({
  key,
  label,
  color,
  count: null,
});

const EMPTY_SALES = {
  amount: null,
  count: null,
  rate: null,
  change: { count: null, amount: null },
};

/**
 * API 가 생기기 전까지 쓰는 빈 대시보드 — 범례 · 불량유형은 시안에 정해져 있어
 * 값 없이도 보인다
 */
export const EMPTY_DASHBOARD: HomeDashboard = {
  order: EMPTY_SALES,
  shipment: EMPTY_SALES,
  production: { quantity: null, rate: null },
  stock: { itemCount: null, normal: null, short: null, excess: null },
  salesTrend: {
    categories: [],
    series: [series("order", "수주금액", "#bad9fd"), series("shipment", "출하금액", "#94decc")],
  },
  productionPlan: {
    categories: [],
    series: [series("plan", "계획수량", "#94decc"), series("result", "실적수량", "#c7b9f5")],
  },
  deliveryDelay: {
    categories: [],
    series: [series("delay", "지연건수", "#fdb2b5")],
  },
  quality: {
    total: null,
    defectRate: null,
    defectCount: null,
    slices: [
      slice("size", "치수불량", "#c7b9f5"),
      slice("look", "외관불량", "#94decc"),
      slice("function", "기능불량", "#fdb2b5"),
      slice("etc", "기타", "#bad9fd"),
    ],
  },
  alerts: [],
};
