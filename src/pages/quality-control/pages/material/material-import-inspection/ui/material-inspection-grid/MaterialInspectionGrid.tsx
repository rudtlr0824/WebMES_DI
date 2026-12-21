import { useEffect } from "react";
import DataGrid, {
  Column,
  Scrolling,
} from "devextreme-react/data-grid";
import { useExportAsDocs } from "@/features/export-docs";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import { PanelHeader, numberColumn } from "@/shared";
import { VERDICT_COLOR } from "../../model/map";
import type { MaterialInspectionRow } from "../../model/types";
import "@/shared/assets/styles/table.scss";
import "./styles.scss";

/** 판정 — 점 12 + 굵은 글자 (예전 화면 모양), 색은 판정 코드 */
const renderStatus = ({ data }: { data: MaterialInspectionRow }) => {
  const color = VERDICT_COLOR[data.verdict];
  return (
    <div className="material-inspection-grid__status">
      <span
        className="material-inspection-grid__status-dot"
        style={{ backgroundColor: color }}
      />
      <span className="material-inspection-grid__status-text" style={{ color }}>
        {data.verdictText}
      </span>
    </div>
  );
};

type MaterialInspectionGridProps = {
  rows: MaterialInspectionRow[];
  /** 목록을 받아 오는 중 — 표에 로딩 표시 */
  isFetching?: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
};

/**
 * 자재수입검사 목록 — `GET /qlt/tmp/list` (2026-10-21 연결).
 * 줄을 고르면(키보드로 옮겨도) 아래 수입검사 · 불량 유형이 그 건으로 바뀐다.
 */
export const MaterialInspectionGrid = ({
  rows,
  isFetching = false,
  selectedId,
  onSelect,
}: MaterialInspectionGridProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  // 들어오면 첫 건을 골라 수입검사 · 불량 유형을 바로 보여 준다 (검수3 #69)
  useAutoSelectFirstRow(rows, Boolean(selectedId), (row) => onSelect(row.id));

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
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      {/* 메뉴명 자재수입검사 → 수입검사 (검수4 #44) 에 맞춘다 */}
      <PanelHeader title="수입검사 목록" count={rows.length} />
      <div className="table-wrapper material-inspection-grid">
        <DataGrid
          // 높이를 준다 — 없으면 행 높이만큼만 차지해 가로 스크롤바가 마지막 행 밑에 붙었다 (비어 있을 때만 패널을 채웠다)
          height="100%"
          dataSource={rows}
          keyExpr="id"
          ref={gridRef}
          showBorders={true}
          width={"100%"}
          showColumnLines
          showRowLines
          wordWrapEnabled={false}
          focusedRowEnabled
          focusedRowKey={selectedId ?? undefined}
          // 고른 줄을 이 화면이 정하므로 onRowClick 이 아니라 여기서 받는다
          // ([1304] 수금 내역과 같은 이유 — 마우스 클릭이 묻히지 않게)
          onFocusedRowChanged={(e) => {
            const id = e.row?.data?.id;
            if (id && id !== selectedId) onSelect(id);
          }}
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <Scrolling mode="standard" showScrollbar="always" />
          {/* 최소폭 합 1685 — 1920 목록 폭(1702) 안에 14 컬럼이 다 들어간다.
              예전 합 2030 은 가로 스크롤을 만들었다.
              발주순번 · 매입처 — 유진선 11-04 [1700] (7541:45753): 순번 → 발주순번,
              매입처 추가 (시안 폭 145). 발주순번은 머리글 필터가 붙어 시안 폭 80 에서
              `발주…` 로 잘려 100 으로 둔다 */}
          <Column
            dataField="receiptDate"
            caption="가입고일자"
            alignment="center"
            minWidth={100}
          />
          <Column
            dataField="orderNo"
            caption="발주번호"
            alignment="center"
            minWidth={140}
          />
          <Column
            dataField="sequence"
            caption="발주순번"
            alignment="center"
            width={100}
          />
          <Column
            dataField="customerName"
            caption="매입처"
            alignment="center"
            minWidth={145}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="itemCode"
            caption="품번"
            alignment="center"
            minWidth={120}
          />
          <Column
            dataField="itemName"
            caption="품명"
            alignment="center"
            minWidth={150}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="specification"
            caption="규격"
            alignment="center"
            minWidth={150}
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
            dataField="quantity"
            caption="수량"
            minWidth={100}
            {...numberColumn("quantity")}
          />
          <Column
            dataField="goodQuantity"
            caption="양품수량"
            minWidth={100}
            {...numberColumn("quantity")}
          />
          <Column
            dataField="defectQuantity"
            caption="불량수량"
            minWidth={100}
            {...numberColumn("quantity")}
          />
          <Column
            dataField="verdictText"
            caption="판정"
            cellRender={renderStatus}
            alignment="center"
            minWidth={100}
          />
          <Column
            dataField="decisionDate"
            caption="판정일자"
            alignment="center"
            minWidth={100}
          />
          <Column
            dataField="remarks"
            caption="검사비고"
            cssClass="remarks-column"
            minWidth={200}
            alignment="center"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
        </DataGrid>
      </div>
    </div>
  );
};
