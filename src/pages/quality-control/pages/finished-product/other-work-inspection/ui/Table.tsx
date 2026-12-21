import { useEffect, useRef } from "react";
import { DataGrid, Column, Selection } from "devextreme-react/data-grid";
import "@/shared/assets/styles/table.scss";
import type { WorkOrderRow } from "../model/types";
import { useExportAsDocs } from "@/features/export-docs";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import { numberColumn } from "@/shared";

/** 판정 색 — 적합 #10C469 · 부적합 #FF5B5B · 시험대기 #F9C851 ([1703] · [1704] 와 같다) */
const JUDGMENT_COLOR: Record<string, string> = {
  Y: "#10C469",
  N: "#FF5B5B",
};

const JudgmentCell = ({ data }: { data: WorkOrderRow }) => {
  if (!data.judgment) return null;
  const color = JUDGMENT_COLOR[data.inspFlg] ?? "#F9C851";
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 4,
      }}
    >
      <span
        style={{
          width: 10,
          height: 10,
          borderRadius: "50%",
          backgroundColor: color,
          display: "inline-block",
        }}
      />
      <span style={{ color }}>{data.judgment}</span>
    </div>
  );
};

export type OtherWorkInspectionTableProps = {
  /** 조회단 검색으로 거른 행 */
  rows: WorkOrderRow[];
  /** 목록을 받아 오는 중 — 표에 로딩 표시 */
  isFetching?: boolean;
  /** 고른 행 — 리본의 "품질검사"·"행삭제" 활성화 조건, 품질검사 대상 */
  onSelectionChange?: (row: WorkOrderRow | null) => void;
  /** 탭에 기억한 고른 행 — 다른 메뉴에 갔다 오면 이 행을 다시 고른다 (하산 2026-11-10) */
  restoreId?: string | null;
};

export const OtherWorkInspectionTable = ({
  rows,
  isFetching = false,
  onSelectionChange,
  restoreId = null,
}: OtherWorkInspectionTableProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  // 선택은 이 그리드가 쥐고 있어(onSelectionChanged) 돌아왔을 때 기억한 행을 그리드에
  // 다시 골라 준다. 목록이 처음 채워질 때 한 번만 — 그 뒤 고른 행은 건드리지 않는다
  const { focusRow, onContentReady } = useGridRowFocus<WorkOrderRow>(gridRef);
  const restoredRef = useRef(false);
  useEffect(() => {
    if (restoredRef.current || rows.length === 0) return;
    restoredRef.current = true;
    if (restoreId && rows.some((row) => row.id === restoreId)) focusRow(restoreId);
  }, [rows, restoreId, focusRow]);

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
          onSelectionChange?.((e.selectedRowsData[0] as WorkOrderRow) ?? null)
        }
      >
        <Selection mode="single" />
        {/* 컬럼은 구버전 시안(3824:55909) 10 개 — 예전의 `가압검사` 는 시안에 없고
            ([1701] 도 07-29 에 뺐다) `검사비고` 는 시안대로 `비고`.
            여기에 양품수량 옆 `불량수량` 을 더한다 (검수3 #109 "mst 불량수량 표현필요",
            목록 API 의 badQty — 품질검사 팝업에서 저장한 값).
            폭은 [1701] 과 같은 규칙: 단위 80 · 비고 200 고정, 나머지는 똑같이 나눈다
            (예전 최소폭 합 1828 은 가로 스크롤을 만들었다) */}
        <Column
          dataField="workOrderNumber"
          caption="작업지시번호"
          alignment="center"
        />
        <Column dataField="itemNumber" caption="품번" alignment="center" />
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
          cellRender={JudgmentCell}
        />
        <Column
          dataField="remark"
          caption="비고"
          alignment="center"
          width={200}
          cellRender={({ value }) => (
            <div className="custom-table-cell left">{value}</div>
          )}
        />
      </DataGrid>
    </div>
  );
};
