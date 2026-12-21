import {
  DataGrid,
  Column,
  GroupPanel,
  Grouping,
} from "devextreme-react/data-grid";
import { useEffect } from "react";
import type { PerformanceStatusRow } from "../model/types";
import "@/shared/assets/styles/table.scss";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader } from "@/shared";

/**
 * 현황 색 — 시안 [1403] 에는 `완료`(초록) 하나뿐이라 생산중 · 생산대기가 같은 노랑이었다
 * (검수3 #71 "생산중, 생산대기 디자인 구분 필요"). 자주검사 현황 시안의 상태 색
 * (7380:116393 — 완료 #10C469 · 진행중 #F9C851 · 미검사 #AAB3C1)을 따른다:
 * 생산완료 = 초록, 생산중 = 노랑, 생산대기(아직 시작 전) = 회색
 */
const STATUS_CLASS: Record<string, string> = {
  생산완료: "",
  생산중: "pending",
  생산대기: "waiting",
};

const renderCell = (value: string) => {
  return (
    <div className="status__outer">
      <div className={`status__wrapper ${STATUS_CLASS[value] ?? "waiting"}`}>
        <div className="status__dot" />
        <span className="status__text">{value}</span>
      </div>
    </div>
  );
};

type PerformanceStatusTableProps = {
  rows: PerformanceStatusRow[];
  loading: boolean;
};

export const PerformanceStatusTable = ({
  rows,
  loading,
}: PerformanceStatusTableProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (loading) {
      grid.beginCustomLoading("로딩 중...");
    } else {
      grid.endCustomLoading();
    }
    return () => grid.endCustomLoading();
  }, [gridRef, loading]);

  return (
    <div className="panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄
          (유진선 2026-08-05: 남은 12개 화면에도 제목이 기본 포함) */}
      <PanelHeader title="실적현황 목록" count={rows.length} />
      <div className="table-wrapper">
        <DataGrid
          className="grid--grouping"
          ref={gridRef}
          // 행이 많아도 패널 밖으로 넘치지 않고 그리드 안에서 스크롤한다
          height="100%"
          dataSource={rows}
          keyExpr="id"
          showBorders
          showRowLines
          showColumnLines
          allowColumnResizing
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          {/* 컬럼 그룹화 (2026-08-04 spec, [1002] 로그인현황과 동일) */}
          <GroupPanel visible />
          <Grouping contextMenuEnabled expandMode="rowClick" />
          {/* 폭 (시안 [1403] 3820:49975): 지시일자 120 · 현황 100 · 단위 80 · 지시수량/실적수량 120 ·
              수주거래처 140 · 비고 300 고정, 작업지시번호 · 품번 · 품명 · 규격 · 주문번호는 남은 폭을
              똑같이 나눈다 (≈144, 시안 137.6). 예전 columnAutoWidth 는 내용에 따라 폭이 매번 달랐다 */}
          {/* 2-test 틀고정 — 가로로 스크롤해도 어느 작업지시인지 보이게 */}
          <Column
            caption="지시일자"
            dataField="instructionDate"
            alignment="center"
            width={120}
            fixed
            fixedPosition="left"
          />
          <Column
            caption="작업지시번호"
            dataField="workOrderNumber"
            alignment="center"
            fixed
            fixedPosition="left"
          />
          <Column
            caption="현황"
            dataField="currentStatus"
            alignment="center"
            width={100}
            cellRender={({ value }) => renderCell(value)}
          />
          <Column caption="품번" dataField="productNumber" alignment="center" />
          <Column
            caption="품명"
            dataField="productName"
            alignment="center"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="규격"
            dataField="standard"
            alignment="center"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="단위"
            dataField="unit"
            alignment="center"
            width={80}
          />
          <Column
            caption="주문번호"
            dataField="orderNumber"
            alignment="center"
          />
          <Column
            caption="지시수량"
            dataField="indicatedQuantity"
            alignment="center"
            width={120}
            cellRender={({ value }) => (
              <div className="custom-table-cell right">{value}</div>
            )}
          />
          <Column
            caption="실적수량"
            dataField="performanceQuantity"
            alignment="center"
            width={120}
            cellRender={({ value }) => (
              <div className="custom-table-cell right">{value}</div>
            )}
          />
          <Column
            caption="수주거래처"
            dataField="businessPartner"
            alignment="center"
            width={140}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="비고"
            dataField="note"
            alignment="center"
            width={300}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
        </DataGrid>
      </div>
    </div>
  );
};
