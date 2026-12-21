/**
 * 메인홈 종합 대시보드 (시안 7400:146779, 유진선 2026-10-23) 의 값.
 * 대시보드 API 가 아직 없다 (2026-10-25 경식님께 요청) — 값이 없으면 null 이고
 * 화면은 빈 값으로 그린다.
 */

/** 전일 대비 증감 — 양수 증가, 음수 감소 */
export type DayChange = {
  count: number | null;
  amount: number | null;
};

/** 수주 · 출하 카드 */
export type SalesKpi = {
  amount: number | null;
  count: number | null;
  /** 전일 대비 금액 증감률 (%) */
  rate: number | null;
  change: DayChange;
};

/** 생산 카드 — 생산실적 수량 · 계획 대비 달성률 */
export type ProductionKpi = {
  quantity: number | null;
  rate: number | null;
};

/** 재고 카드 — 현재 재고 품목 수 · 정상 / 부족 / 과다 품목 수 */
export type StockKpi = {
  itemCount: number | null;
  normal: number | null;
  short: number | null;
  excess: number | null;
};

/** 막대 차트 — 계열마다 categories 와 같은 순서의 값 */
export type ChartSeries = {
  key: string;
  label: string;
  color: string;
  values: (number | null)[];
};

export type BarChartData = {
  categories: string[];
  series: ChartSeries[];
};

/** 품질 현황 — 불량유형별 건수 */
export type QualitySlice = {
  key: string;
  label: string;
  color: string;
  count: number | null;
};

export type QualitySummary = {
  total: number | null;
  defectRate: number | null;
  defectCount: number | null;
  slices: QualitySlice[];
};

export type AlertType = "납기지연" | "재고부족" | "설비이상" | "작업지시";

/** 주요 알림 한 줄 */
export type DashboardAlert = {
  id: string;
  type: AlertType;
  message: string;
  time: string;
};

export type HomeDashboard = {
  order: SalesKpi;
  shipment: SalesKpi;
  production: ProductionKpi;
  stock: StockKpi;
  salesTrend: BarChartData;
  productionPlan: BarChartData;
  deliveryDelay: BarChartData;
  quality: QualitySummary;
  alerts: DashboardAlert[];
};
