import { useEffect } from "react";
import { Column, DataGrid, Paging, Scrolling } from "devextreme-react/data-grid";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader } from "@/shared";
import type { SelfInspectionRow, StageVerdict } from "../model/stats";

const VerdictBadge = ({ verdict }: { verdict: StageVerdict }) =>
  verdict.tone === "none" ? null : (
    <span className={`sis-badge sis-badge--${verdict.tone}`}>{verdict.text}</span>
  );

const stageCell =
  (key: "first" | "middle" | "last" | "final") =>
  ({ data }: { data: SelfInspectionRow }) => (
    <div className="sis-table__stage">
      <VerdictBadge verdict={data[key]} />
    </div>
  );

type InspectionTableProps = {
  rows: SelfInspectionRow[];
  isFetching?: boolean;
};

/**
 * 자주검사 목록 — `GET /qlt/jaju-his` (시안 7380:116474).
 * 폭: 손잡이 20 · 순번 60 · 공정 ~ 규격 150 · 진행이력(초물 · 중물 · 종물) 584 를 셋으로 ·
 * 최종판정 100 · 작업자 · 등록일자 150
 */
export const InspectionTable = ({ rows, isFetching = false }: InspectionTableProps) => {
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
    <section className="sis-panel sis-table panel">
      <PanelHeader title="자주검사 목록" count={rows.length} />
      <div className="sis-table__wrapper">
        <DataGrid
          ref={gridRef}
          className="sis-table__grid"
          dataSource={rows}
          keyExpr="id"
          height="100%"
          showBorders
          showRowLines
          showColumnLines
          allowColumnResizing
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <Scrolling mode="standard" showScrollbar="always" useNative />
          <Paging enabled={false} />
          <Column
            name="row-handle"
            caption=""
            width={20}
            cssClass="sis-table__row-handle"
            allowResizing={false}
            cellRender={() => null}
          />
          <Column caption="순번" dataField="rn" alignment="center" width={60} />
          {/* 목록 칸은 모두 가운데 — 검수3 #116 "자주검사 목록 컬럼 중앙에 표현" */}
          <Column caption="공정" dataField="process" alignment="center" width={150} />
          <Column caption="대그룹" dataField="group" alignment="center" width={150} />
          <Column caption="품번" dataField="itemCode" alignment="center" width={150} />
          <Column caption="품명" dataField="itemName" alignment="center" width={150} />
          <Column caption="규격" dataField="spec" alignment="center" width={150} />
          <Column
            caption="진행이력 (판정 - 검사시간)"
            alignment="center"
            cssClass="sis-table__stage-band"
          >
            <Column caption="초물" alignment="center" minWidth={150} cssClass="sis-table__stage-cell" cellRender={stageCell("first")} />
            <Column caption="중물" alignment="center" minWidth={150} cssClass="sis-table__stage-cell" cellRender={stageCell("middle")} />
            <Column caption="종물" alignment="center" minWidth={150} cssClass="sis-table__stage-cell" cellRender={stageCell("last")} />
          </Column>
          <Column caption="최종판정" alignment="center" width={100} cssClass="sis-table__stage-cell" cellRender={stageCell("final")} />
          <Column caption="작업자" dataField="worker" alignment="center" width={150} />
          <Column caption="등록일자" dataField="registeredAt" alignment="center" width={150} />
        </DataGrid>
      </div>
    </section>
  );
};
