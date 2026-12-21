import { useEffect } from "react";
import {
  DataGrid,
  Column,
  Selection,
} from "devextreme-react/data-grid";
import type { ShippingInspectionRow } from "../model/types";
import { useExportAsDocs } from "@/features/export-docs";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import { numberColumn } from "@/shared";
import "@/shared/assets/styles/table.scss";

const LeftText = ({ value }: { value: string }) => (
  <div className="custom-table-cell left">{value}</div>
);

/**
 * 판정 색 — 적합 #10C469 · 부적합 #FF5B5B · 검사대기 #F9C851, 그 밖의 값은 회색.
 * 출하검사 현황 · [1703] 수입검사 현황과 같은 칸 (검수3 #106 "판정값 색상 표").
 * 색은 코드(`inspFlg`)로 고르고 글자는 서버 이름(`gbn`)을 쓴다
 */
const VERDICT_COLOR: Record<string, string> = {
  Y: "#10C469",
  N: "#FF5B5B",
  "": "#F9C851",
};
const OTHER_VERDICT_COLOR = "#666666";

const renderVerdict = ({ data }: { data: ShippingInspectionRow }) => {
  const color = VERDICT_COLOR[data.inspFlg] ?? OTHER_VERDICT_COLOR;
  const text = data.verdict || (data.inspFlg ? data.inspFlg : "검사대기");
  return (
    <div
      className="custom-status-cell"
      style={{ backgroundColor: `${color}1A` }}
    >
      <span className="status-badge" style={{ background: color }} />
      <span style={{ color }}>{text}</span>
    </div>
  );
};

export type ShippingInspectionTableProps = {
  /** 조회단 검색으로 거른 행 */
  rows: ShippingInspectionRow[];
  /** 목록을 받아 오는 중 — 표에 로딩 표시 */
  isFetching?: boolean;
  /** 고른 행 — 리본의 "출하검사"·"행삭제" 활성화 조건, 품질검사 대상 */
  onSelectionChange?: (row: ShippingInspectionRow | null) => void;
  /** 탭에 기억한 고른 행 — 다른 메뉴에 갔다 오면 이 행을 다시 고른다 (하산 2026-11-10) */
  restoreId?: string | null;
};

export const ShippingInspectionTable = ({
  rows,
  isFetching = false,
  onSelectionChange,
  restoreId = null,
}: ShippingInspectionTableProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  // 들어오면 첫 행을 골라 불량 유형을 바로 보여 준다 (검수3 #69). 선택은 이 그리드가
  // 쥐고 있어(onSelectionChanged) 행이 그려진 뒤 고르도록 focusRow 에 맡긴다.
  // 탭에 기억한 행이 목록에 있으면 첫 행 대신 그 행을 고른다
  const { focusRow, onContentReady } =
    useGridRowFocus<ShippingInspectionRow>(gridRef);
  useAutoSelectFirstRow(rows, false, (row) =>
    focusRow(restoreId && rows.some((r) => r.id === restoreId) ? restoreId : row.id),
  );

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
    <div className="table-wrapper">
      {/* 높이를 주지 않으면 표가 행 수만큼 늘어나 감싼 칸(overflow: hidden)에 잘리고,
          스크롤바가 없어 아래 행으로 갈 수 없었다 (검수4 #45 스크롤 점검 2026-10-28) */}
      <DataGrid
        height="100%"
        dataSource={rows}
        keyExpr="id"
        ref={gridRef}
        onContentReady={onContentReady}
        showBorders
        showRowLines
        showColumnLines
        allowColumnResizing
        onContextMenuPreparing={handleContextMenuPreparing}
        onSelectionChanged={(e) =>
          onSelectionChange?.((e.selectedRowsData[0] as ShippingInspectionRow) ?? null)
        }
      >
        <Selection mode="single" />
        {/* 컬럼 폭은 시안(7069:69681) 그대로 — 단위 80 · 수량 셋 120 · 비고 300 고정,
            나머지 7 개는 남는 폭을 똑같이 나눈다. 유진선 2026-10-23: 작업지시번호 ·
            지시수량 · 생산수량 삭제 */}
        <Column dataField="orderNumber" caption="주문번호" alignment="center" />
        <Column
          dataField="client"
          caption="거래처"
          alignment="center"
          cellRender={LeftText}
        />
        <Column dataField="itemNumber" caption="품번" alignment="center" />
        <Column
          dataField="itemName"
          caption="품명"
          alignment="center"
          cellRender={LeftText}
        />
        <Column
          dataField="spec"
          caption="규격"
          alignment="center"
          cellRender={LeftText}
        />
        <Column dataField="inspectionDate" caption="검사일자" alignment="center" />
        <Column dataField="unit" caption="단위" alignment="center" width={80} />
        <Column
          dataField="orderQty"
          caption="주문수량"
          width={120}
          {...numberColumn("quantity")}
        />
        <Column
          dataField="goodQty"
          caption="양품수량"
          width={120}
          {...numberColumn("quantity")}
        />
        <Column
          dataField="defectiveQty"
          caption="불량수량"
          width={120}
          {...numberColumn("quantity")}
        />
        <Column
          dataField="verdict"
          caption="판정"
          alignment="center"
          cellRender={renderVerdict}
        />
        <Column
          dataField="remark"
          caption="비고"
          alignment="center"
          width={300}
          cellRender={LeftText}
        />
      </DataGrid>
    </div>
  );
};
