import { useEffect } from "react";
import {
  DataGrid,
  Column,
  GroupPanel,
  Grouping,
} from "devextreme-react/data-grid";
import type { InspectionResultRow } from "../model/types";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";

const renderCell = (data: InspectionResultRow) => {
  return (
    <div className="custom-status-cell">
      <span
        className="status-badge"
        style={{
          background: data.judgmentColor?.toString(),
        }}
      />
      <span style={{ color: data.judgmentColor?.toString() }}>
        {data.judgment}
      </span>
    </div>
  );
};

type OtherWorkInpectionTableProps = {
  /** 조회단 검색으로 거른 행 */
  rows: InspectionResultRow[];
  /** 목록을 받아 오는 중 — 표에 로딩 표시 */
  isFetching?: boolean;
};

export const OtherWorkInpectionTable = ({
  rows,
  isFetching = false,
}: OtherWorkInpectionTableProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (isFetching) {
      grid.beginCustomLoading("로딩 중...");
    } else {
      grid.endCustomLoading();
      // 빈 결과는 로딩 중에 그려져 `데이터가 없습니다` 가 숨은 채 남는다 — 로딩을 끈 뒤 다시 그린다
      grid.repaint();
    }
    return () => grid.endCustomLoading();
  }, [gridRef, isFetching]);

  return (
    <div className="panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄
          (유진선 2026-08-05: 남은 12개 화면에도 제목이 기본 포함) */}
      <PanelHeader
        title="계획생산 작업검사 현황 목록"
        count={rows.length}
      />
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
          {/* 구버전 시안(3411:32296) 11 컬럼 — 예전의 `가입일자`(값 `NA`) 는 시안에 없다
              ([1702] 의 `가압검사` 처럼 남은 것). 단위 80 · 판정 100 · 검사비고 300 고정,
              나머지는 남는 폭을 나눈다 (예전 최소폭 합 1781 은 가로 스크롤을 만들었다) */}
          <Column
            dataField="workOrderNo"
            caption="작업지시번호"
            alignment="center"
          />
          <Column
            dataField="itemCode"
            caption="품번"
            alignment="center"
          />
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
            dataField="unit"
            caption="단위"
            alignment="center"
            width={80}
          />
          <Column
            dataField="workOrderQty"
            caption="작업지시수량"
            {...numberColumn("quantity")}
          />
          <Column
            dataField="actualQty"
            caption="실적수량"
            {...numberColumn("quantity")}
          />
          <Column
            dataField="goodQty"
            caption="양품수량"
            {...numberColumn("quantity")}
          />
          <Column
            dataField="defectiveQty"
            caption="불량수량"
            {...numberColumn("quantity")}
          />
          <Column
            dataField="judgment"
            caption="판정"
            alignment="center"
            cellRender={({ data }) => renderCell(data)}
            width={100}
          />
          <Column
            dataField="remark"
            caption="검사비고"
            alignment="center"
            allowSorting={false}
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
