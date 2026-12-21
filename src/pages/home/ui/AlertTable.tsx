import { DataGrid, Column } from "devextreme-react/data-grid";
import { PanelHeader } from "@/shared";
import type { AlertType, DashboardAlert } from "../model/types";

/** 구분 배지 색 — 시안 7395:143584 ~ 143587 */
const ALERT_TONE: Record<AlertType, string> = {
  납기지연: "delay",
  재고부족: "stock",
  설비이상: "equipment",
  작업지시: "order",
};

const TypeBadge = ({ data }: { data: DashboardAlert }) => (
  <span className={`home-alerts__badge home-alerts__badge--${ALERT_TONE[data.type] ?? "equipment"}`}>
    {data.type}
  </span>
);

const LeftText = ({ value }: { value: string }) => (
  <div className="custom-table-cell left">{value}</div>
);

/** 시안 7400:147381 주요 알림 — 구분 150 · 내용 · 시간 100 */
export const AlertTable = ({ alerts }: { alerts: DashboardAlert[] }) => (
  <section className="panel panel--list home-alerts">
    <PanelHeader title="주요 알림" printable={false} />
    <DataGrid
      className="home-alerts__grid"
      dataSource={alerts}
      keyExpr="id"
      height="100%"
      showBorders
      showColumnLines
      showRowLines
      allowColumnReordering={false}
      headerFilter={{ visible: false }}
    >
      <Column dataField="type" caption="구분" alignment="center" width={150} cellRender={TypeBadge} />
      <Column dataField="message" caption="내용" alignment="center" cellRender={LeftText} />
      <Column dataField="time" caption="시간" alignment="center" width={100} />
    </DataGrid>
  </section>
);
