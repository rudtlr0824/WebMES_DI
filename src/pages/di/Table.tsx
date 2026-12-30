// 기존 performance-status/ui/Table.tsx를 복사해 전용 조회 열과 선택 동작을 분리했다.
import { DataGrid, Column, GroupPanel, Grouping, Paging, Pager, Selection, HeaderFilter } from "devextreme-react/data-grid";
import { useMemo } from "react";
import "@/shared/assets/styles/table.scss";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader } from "@/shared";
import type { Row, Scalar, View } from "./model";
import { display } from "./model";

type Props = { data: View; locked?: boolean; selectedId?:string; select: (row?: Row) => void; edit: (row: Row) => void; children?: import("react").ReactNode };

function valueCell({ value }: { value: Scalar }) {
  const kind = typeof value === "string" && (
    /^(불합격|지연|미출하 지연|기한 초과|부족|규격 이탈|반려|정지|조치 필요|반복 |온도 상한|진동 상한)/.test(value)
      ? "bad" : /^(정상|완료|준수|합격|승인|규격 내|완납|가동)$/.test(value) ? "ok" : "");
  return kind ? <span className={"di-badge di-badge--" + kind}>{value}</span> : <>{display(value)}</>;
}

export function Table({ data, select, edit, children, locked, selectedId }: Props) {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  // 열 이름과 사용자 입력은 DevExtreme 필드 경로로 해석되지 않도록 분리한다.
  const rows = useMemo(() => data.rows.map((row, index) => ({
    id: row.id, index, ...Object.fromEntries(data.columns.map((label, i) => ["c" + i, row.cells[label]])),
  })), [data]);
  return <div className="panel di-panel">
    <PanelHeader title={data.title} count={rows.length} />
    {children}
    <div className="table-wrapper">
      <DataGrid ref={gridRef} className="grid--grouping" height="100%" dataSource={rows} keyExpr="id"
        disabled={locked} {...(selectedId ? {selectedRowKeys:[selectedId]} : {})}
        showBorders showColumnLines showRowLines allowColumnResizing allowColumnReordering
        columnAutoWidth columnMinWidth={95} columnResizingMode="widget"
        noDataText="조회된 자료가 없습니다."
        onContextMenuPreparing={handleContextMenuPreparing}
        onRowClick={e => { if (e.rowType === "data") select(data.rows[e.data.index]); }}
        onSelectionChanged={(e) => select(data.rows[e.selectedRowsData[0]?.index])}
        onRowDblClick={(e) => { if (e.rowType === "data" && data.editable && (e.event?.detail ?? 2) >= 2) edit(data.rows[e.data.index]); }}>
        <GroupPanel visible />
        <Grouping contextMenuEnabled expandMode="rowClick" />
        <Selection mode="single" />
        <HeaderFilter visible />
        <Paging defaultPageSize={50} />
        <Pager showInfo showPageSizeSelector allowedPageSizes={[25, 50, 100]} visible="auto" />
        {data.columns.map((label, i) => <Column key={label} caption={label} dataField={"c" + i}
          fixed={i === 0} fixedPosition="left" cellRender={valueCell}
          minWidth={Math.max(110, label.length * 15 + 52)} />)}
      </DataGrid>
    </div>
  </div>;
}

export function Overview({ data }: { data: View }) {
  const buckets = new Map<string, number>();
  if (data.chart) {
    const [x, y] = data.chart;
    for (const row of data.rows) {
      const k = String(row.cells[x]);
      buckets.set(k, (buckets.get(k) ?? 0) + Number(row.cells[y]));
    }
  }
  const points = [...buckets].sort(([a], [b]) => a.localeCompare(b)).slice(-12);
  const target = data.metrics[0]?.target;
  const max = Math.max(1, target ?? 0, ...points.map(([, v]) => v));
  if (!points.length && !data.metrics.length) return null;
  return <section className="di-overview">
    {data.metrics.length > 0 && <div className="di-metrics">
      {data.metrics.map((m) => <div key={m.label}>
        <span>{m.label}</span><strong>{display(m.value)} <small>{m.unit}</small></strong>
        {m.target && <span>목표 {m.target} {m.unit}</span>}
      </div>)}
    </div>}
    {points.length > 0 && <figure className="di-chart">
      <figcaption>{data.chart?.join("별 ")}{buckets.size > 12 && " · 최근 12개"}</figcaption>
      <div>{points.map(([label, value]) => <div className="di-bar" key={label}
        title={label + "　" + display(value)}>
        <strong>{display(value)}</strong>
        <i style={{ height: 66 * value / max }} />
        <span>{label}</span>
      </div>)}</div>
    </figure>}
  </section>;
}
