import { useEffect } from "react";
import {
  DataGrid,
  Column,
  GroupPanel,
  Grouping,
} from "devextreme-react/data-grid";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import type { InspectionVerdict, ShippingInspectionStatusRow } from "../model/types";

/** 판정 색 — 적합 #10C469 · 부적합 #FF5B5B · 검사대기 #F9C851 ([1703] 과 같다).
 *  응답 설명의 Z 는 아직 실제 값이 없어 이름만 회색으로 보인다 */
const VERDICT_COLOR: Record<InspectionVerdict, string> = {
  Y: "#10C469",
  N: "#FF5B5B",
  WAIT: "#F9C851",
  OTHER: "#666666",
};

const renderStatus = ({ data }: { data: ShippingInspectionStatusRow }) => {
  const color = VERDICT_COLOR[data.verdict];
  return (
    <div
      className="custom-status-cell"
      style={{ backgroundColor: `${color}1A` }}
    >
      <span className="status-badge" style={{ background: color }} />
      <span style={{ color }}>{data.verdictText}</span>
    </div>
  );
};

type ShippingInspectionTableProps = {
  rows: ShippingInspectionStatusRow[];
  /** 목록을 받아 오는 중 — 표에 로딩 표시 */
  isFetching?: boolean;
};

export const ShippingInspectionTable = ({
  rows,
  isFetching = false,
}: ShippingInspectionTableProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (isFetching) grid.beginCustomLoading("로딩 중...");
    else grid.endCustomLoading();
    return () => grid.endCustomLoading();
  }, [gridRef, isFetching]);

  return (
    <div className="panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄
          (유진선 2026-08-05: 남은 12개 화면에도 제목이 기본 포함) */}
      <PanelHeader title="출하검사 현황 목록" count={rows.length} />
      <div className="table-wrapper">
        <DataGrid
          className="grid--grouping"
          height="100%"
          dataSource={rows}
          keyExpr="id"
          ref={gridRef}
          showBorders
          showRowLines
          showColumnLines
          allowColumnResizing
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          {/* 컬럼 그룹화 (2026-08-04 spec, [1002] 로그인현황과 동일) */}
          <GroupPanel visible />
          <Grouping contextMenuEnabled expandMode="rowClick" />
          {/* 구버전 시안(3411:31850) 15 컬럼에서 유진선 2026-10-23: 작업지시번호 · 지시수량 ·
              생산수량 · 불량수량 · 가압검사를 뺐다 → 10 컬럼.
              단위 80 · 수주번호 140 고정, 나머지는 남는 폭을 나눈다 */}
          <Column
            dataField="salesOrderNo"
            caption="수주번호"
            alignment="center"
            width={140}
          />
          <Column
            dataField="client"
            caption="거래처"
            alignment="center"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column dataField="itemCode" caption="품번" alignment="center" />
          <Column
            dataField="itemName"
            caption="품명"
            alignment="center"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="spec"
            caption="규격"
            alignment="center"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="inspectionDate"
            caption="검사일자"
            alignment="center"
          />
          <Column dataField="unit" caption="단위" alignment="center" width={80} />
          <Column
            dataField="orderQty"
            caption="수주수량"
            {...numberColumn("quantity")}
          />
          <Column
            dataField="goodQty"
            caption="양품수량"
            {...numberColumn("quantity")}
          />
          <Column
            dataField="verdictText"
            caption="판정"
            alignment="center"
            cellRender={renderStatus}
          />
        </DataGrid>
      </div>
    </div>
  );
};
