import { useMemo, useState, type ReactNode } from "react";
import dayjs from "dayjs";
import { PanelHeader } from "@/shared";
import { useSysCodeByClass } from "@/entities/sys-code";
import { createMockDashboard } from "../model/mock";
import { DashboardRibbon } from "../ui/DashboardRibbon";
import { OrderCard, ProductionCard, ShipmentCard, StockCard } from "../ui/KpiCards";
import { BarChart } from "../ui/BarChart";
import { QualityPanel } from "../ui/QualityPanel";
import { AlertTable } from "../ui/AlertTable";
import { DashboardSettings } from "../ui/DashboardSettings";
import "./home.scss";

const today = () => dayjs().format("YYYY-MM-DD");

/** 사업장 공통코드 (작업장 1 · 2 · 3 …) */
const SITE_CLSS = "L-999";

const ChartPanel = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="panel panel--list home-panel">
    <PanelHeader title={title} printable={false} />
    {children}
  </section>
);

/**
 * 메인홈 종합 대시보드 — 시안 7400:146779 (유진선 2026-10-23 요청).
 * 대시보드 API 가 아직 없어 (2026-10-25 경식님께 요청) 시안의 예시 값을 보여 준다 —
 * 날짜 축만 기준일자를 따른다. 사업장(L-999)은 API 가 생기면 조회 조건으로 쓴다.
 */
export const Home = () => {
  const [date, setDate] = useState(today);
  const [site, setSite] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const dashboard = useMemo(() => createMockDashboard(date), [date]);
  const siteQuery = useSysCodeByClass(SITE_CLSS);
  const siteOptions = useMemo(
    () => [
      { label: "전체", value: "" },
      ...(siteQuery.data ?? []).map((code) => ({ label: code.clssDesc.trim(), value: code.clssCd })),
    ],
    [siteQuery.data],
  );

  return (
    <main className="home">
      <DashboardRibbon
        date={date}
        site={site}
        siteOptions={siteOptions}
        onDateChange={setDate}
        onSiteChange={setSite}
        onReset={() => {
          setDate(today());
          setSite("");
        }}
        onSettingsClick={() => setSettingsOpen((open) => !open)}
      />
      {/* 시안 7400:147531 — 설정을 열면 내용 옆(8 띄워) 오른쪽에 설정 패널 288 이 붙는다 */}
      <div className="home__body">
        <div className="home__content">
          <div className="home__kpis">
            <OrderCard kpi={dashboard.order} />
            <ShipmentCard kpi={dashboard.shipment} />
            <ProductionCard kpi={dashboard.production} />
            <StockCard kpi={dashboard.stock} />
          </div>
          <div className="home__charts">
            <ChartPanel title="수주 / 출하 추이">
              <BarChart unit="백만원" {...dashboard.salesTrend} />
            </ChartPanel>
            <ChartPanel title="생산계획 대비 실적">
              <BarChart unit="개" {...dashboard.productionPlan} />
            </ChartPanel>
          </div>
          <div className="home__bottom">
            <ChartPanel title="납기 지연 현황">
              <BarChart unit="건" {...dashboard.deliveryDelay} />
            </ChartPanel>
            <QualityPanel quality={dashboard.quality} />
            <AlertTable alerts={dashboard.alerts} />
          </div>
        </div>
        {settingsOpen && <DashboardSettings onClose={() => setSettingsOpen(false)} />}
      </div>
    </main>
  );
};
