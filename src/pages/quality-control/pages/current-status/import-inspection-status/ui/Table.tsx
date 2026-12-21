import { useEffect, useMemo } from "react";
import {
  DataGrid,
  Column,
  GroupPanel,
  Grouping,
} from "devextreme-react/data-grid";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import type { ImportInspectionRow, InspectionVerdict } from "../model/types";

/** 판정 색 — 적합 #10C469 · 부적합 #FF5B5B · 시험대기 #F9C851 (기존 화면 색),
 *  무검사품과 모르는 코드는 회색 */
const VERDICT_COLOR: Record<InspectionVerdict, string> = {
  Y: "#10C469",
  N: "#FF5B5B",
  M: "#666666",
  WAIT: "#F9C851",
  OTHER: "#666666",
};

const renderStatus = ({ data }: { data: ImportInspectionRow }) => {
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

type ImportInspectionTableProps = {
  rows: ImportInspectionRow[];
  /** 목록을 받아 오는 중 — 표에 로딩 표시 */
  isFetching?: boolean;
  /** 조회단 `검색` — 화면에서 거른다. 비우면 원래 목록 */
  searchText?: string;
};

export const ImportInspectionTable = ({
  rows: allRows,
  isFetching = false,
  searchText = "",
}: ImportInspectionTableProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (isFetching) grid.beginCustomLoading("로딩 중...");
    else grid.endCustomLoading();
    return () => grid.endCustomLoading();
  }, [gridRef, isFetching]);

  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    if (!term) return allRows;
    return allRows.filter((row) =>
      [
        row.orderNumber,
        row.inaudNumber,
        row.itemCode,
        row.itemName,
        row.spec,
        row.verdictText,
        row.remark,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [allRows, searchText]);

  return (
    <div className="panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄
          (유진선 2026-08-05: 남은 12개 화면에도 제목이 기본 포함) */}
      <PanelHeader title="수입검사 현황 목록" count={rows.length} />
      <div className="table-wrapper import-inspection-table">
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
          {/* 단위 80 · 판정 100 · 검사비고 200 · 두 순번 고정, 나머지 10 개는 남는 폭을
              나눈다 — 1920 목록 폭(1702) 안에 15 컬럼이 다 들어간다.
              예전에는 최소폭 180/120 과 columnAutoWidth 로 합이 2361 이라 가로 스크롤.
              유진선 11-04 [1703] (7541:46255): 도장 두께 · 수주번호 · 수주거래처를 빼고
              발주순번 · 가입고번호 · 가입고순번을 넣는다 */}
          <Column
            dataField="inaudDate"
            caption="가입고일자"
            alignment="center"
          />
          <Column
            dataField="orderNumber"
            caption="발주번호"
            alignment="center"
          />
          <Column
            dataField="orderSeq"
            caption="발주순번"
            alignment="center"
            width={100}
          />
          <Column
            dataField="inaudNumber"
            caption="가입고번호"
            alignment="center"
          />
          <Column
            dataField="inaudSeq"
            caption="가입고순번"
            alignment="center"
            width={110}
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
            dataField="qty"
            caption="수량"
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
            dataField="verdictText"
            caption="판정"
            alignment="center"
            cellRender={renderStatus}
            width={100}
          />
          <Column
            dataField="verdictDate"
            caption="판정일자"
            alignment="center"
          />
          <Column
            dataField="remark"
            caption="검사비고"
            alignment="center"
            width={200}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
        </DataGrid>
      </div>
    </div>
  );
};
