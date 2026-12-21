import { PanelHeader, numberColumn } from "@/shared";
import {
  DataGrid,
  Column,
  LoadPanel,
  Scrolling,
} from "devextreme-react/data-grid";
import {
  useManJbPerformanceHistory,
  type ManJbPerformanceHistory,
} from "@/entities/man-jb";
import { useExportAsDocs } from "@/features/export-docs";
import { useEffect, useState } from "react";
import { StatusCheckModal } from "../status-check-modal";
import { usePerformanceRibbon } from "../../model/ribbon.store";
import "./styles.scss";

type PerformanceHistoryTableProps = {
  prodOrdNo: string;
  routCd?: string;
  procLotNo?: string | null;
  onRowClick?: (record: ManJbPerformanceHistory) => void;
  /** 방금 저장한 새 실적 — 목록에 들어오면 그 행에 포커스를 두고 연다 */
  focusProcLotNo?: string | null;
  /** 저장한 실적을 연 뒤 — 화면이 기다리던 값을 비운다 */
  onFocusApplied?: () => void;
};

const leftCell = (value: string) => (
  <div className="performance-table-cell left" title={value || undefined}>
    <span className="performance-table-ellipsis">{value}</span>
  </div>
);
/** 시안 [1402] 6128:61413 — `2026-01-01 12:04:01`. 칸이 좁으면 날짜와 시간이 두 줄로 나뉜다 */
const formatDateTime = (value?: string | null) => {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

const dateTimeCell = (value?: string | null) => (
  <div className="performance-table-date-cell">{formatDateTime(value)}</div>
);
const workerCell = (makeUsrId: string, makeUsrNm: string) => {
  const worker = [makeUsrId, makeUsrNm].filter(Boolean).join(" / ");

  return leftCell(worker);
};

// Stable module-level constants — prevents new reference on every render
const EMPTY_HISTORY: ManJbPerformanceHistory[] = [];

// Stable module-level render functions — prevents DevExtreme template manager infinite loop
const renderDateTimeCell = ({ value }: { value?: string | null }) =>
  dateTimeCell(value);
const renderWorkerCell = ({
  data,
}: {
  data: { makeUsrId: string; makeUsrNm: string };
}) => workerCell(data.makeUsrId, data.makeUsrNm);

export const PerformanceHistoryTable = ({
  prodOrdNo,
  routCd = "",
  procLotNo,
  onRowClick,
  focusProcLotNo,
  onFocusApplied,
}: PerformanceHistoryTableProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const {
    data: performanceHistory = EMPTY_HISTORY,
    isFetching,
    isLoading,
    status,
  } = useManJbPerformanceHistory({
    prodOrdNo,
    routCd,
    procLotNo,
  });
  console.log("isFetching:", isFetching);
  console.log("isLoading:", isLoading);
  console.log("status:", status);
  const [statusCheckOpen, setStatusCheckOpen] = useState(false);
  const [selectedProcLotNo, setSelectedProcLotNo] = useState<string | null>(null);
  const effectiveProcLotNo = procLotNo || selectedProcLotNo;

  // VER.3 [1402]: "실적현황 확인" 은 리본으로 이동 — 동작만 올려 둔다
  useEffect(() => {
    usePerformanceRibbon.getState().setStatusCheck({
      open: () => setStatusCheckOpen(true),
      canOpen: Boolean(effectiveProcLotNo),
    });
    return () => usePerformanceRibbon.getState().setStatusCheck(null);
  }, [effectiveProcLotNo]);

  /*
   * 새 실적을 저장하면 목록을 다시 불러온다. 그 실적이 들어오면 행에 포커스를
   * 둔다 — 그러면 onFocusedRowChanged 가 행을 누른 것처럼 폼을 그 실적으로
   * 연다. 키(rn)는 순번이라 새 실적이 예전 포커스 행과 같은 번호를 받을 수
   * 있다 — 그때는 포커스를 한 번 풀었다가 다시 둬야 이벤트가 온다
   */
  useEffect(() => {
    if (!focusProcLotNo || isFetching) return;
    const row = performanceHistory.find((r) => r.procLotNo === focusProcLotNo);
    const grid = gridRef.current?.instance();
    if (!row || !grid) return;
    if (grid.option("focusedRowKey") === row.rn) {
      grid.option("focusedRowKey", null);
    }
    grid.option("focusedRowKey", row.rn);
  }, [focusProcLotNo, isFetching, performanceHistory, gridRef]);


  return (
    <div className="performance-table panel">
      {/* VER.3 [1402]: 디테일 리스트 헤더 — 제목 | 전체 N건 + 검색 + 인쇄 */}
      <PanelHeader
        title="실적 이력"
        count={performanceHistory.length}
        onSearch={() => {}}
      />
      {statusCheckOpen && effectiveProcLotNo && (
        <StatusCheckModal
          open
          onClose={() => setStatusCheckOpen(false)}
          procLotNo={effectiveProcLotNo}
        />
      )}
      <DataGrid
        className="performance-table__datagrid"
        ref={gridRef}
        keyExpr={"rn"}
        dataSource={isFetching ? undefined : performanceHistory}
        noDataText={isFetching ? "" : "데이터가 없습니다."}
        showBorders
        showColumnHeaders
        showColumnLines
        showRowLines
        height={"100%"}
        width={"100%"}
        allowColumnResizing
        focusedRowEnabled
        onContextMenuPreparing={handleContextMenuPreparing}
        onRowClick={(e) => {
          if (e.rowType !== "data") return;
          const data = e.data as ManJbPerformanceHistory;
          setSelectedProcLotNo(data.procLotNo);
          onRowClick?.(data);
        }}
        onFocusedRowChanged={(e) => {
          // 저장한 실적에 포커스가 왔을 때만 — 행 클릭은 onRowClick 이 맡는다
          const data = e.row?.data as ManJbPerformanceHistory | undefined;
          if (!focusProcLotNo || data?.procLotNo !== focusProcLotNo) return;
          setSelectedProcLotNo(data.procLotNo);
          onRowClick?.(data);
          onFocusApplied?.();
        }}
      >
        <LoadPanel enabled showPane={isFetching} showIndicator={isFetching} />

        <Scrolling mode="standard" useNative={true} showScrollbar="always" />
        {/* 시안 6128:61413: 순서 50 · 실적수량 100, 담당자 · 시작시간 · 종료시간은 남은 폭을
            똑같이 (시안 136.7). 시작·종료시간은 가운데, 좁으면 두 줄.
            순서는 머리글 필터가 있어 50 이면 글자가 가려진다 — 여백 8×2 + 가운데 맞춤용
            숨은 아이콘 16 + 글자 여백 3×2 + "순서" 21 + 필터 16 이 들어가는 80 */}
        <Column caption="순서" dataField="rn" alignment="center" width={80} />
        <Column
          caption="담당자"
          dataField="makeUsrNm"
          alignment="left"
          cssClass="performance-table-col--truncate"
          cellRender={renderWorkerCell}
        />
        <Column
          caption="실적수량"
          dataField="itmQty"
          width={100}
          {...numberColumn("quantity")}
        />
        <Column
          caption="시작시간"
          dataField="makeDt"
          alignment="center"
          cellRender={renderDateTimeCell}
        />
        <Column
          caption="종료시간"
          dataField="makeEndDt"
          alignment="center"
          cellRender={renderDateTimeCell}
        />
      </DataGrid>
    </div>
  );
};
