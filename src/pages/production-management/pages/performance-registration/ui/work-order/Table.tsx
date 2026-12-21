import { PanelHeader } from "@/shared";
import {
  DataGrid,
  Column,
  LoadPanel,
  Selection,
  type DataGridTypes,
} from "devextreme-react/data-grid";
import { useManJbRouteList, type ManJbRoute } from "@/entities/man-jb";
import { useExportAsDocs } from "@/features/export-docs";
import { useEffect, useMemo, useRef } from "react";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

const EMPTY_ROUTE_LIST: ManJbRoute[] = [];

type WorkOrderTableProps = {
  prodOrdNo: string;
  procLotNo?: string | null;
  onSelectedRouteChange?: (route: ManJbRoute | null) => void;
};

const renderProcessCell = (row: ManJbRoute) => (
  <div className="process-cell">
    <span className="process-cell__number">{row.routCd}</span>
    <span className="process-cell__name">{row.routNm}</span>
  </div>
);

const renderCompletionCell = (value: string) => (
  <div className="completion-cell">
    <span className="completion-cell__value">{value}</span>
  </div>
);

// Stable module-level constants — prevents new reference on every render
const EMPTY_SELECTION: number[] = [];

// Stable module-level render functions — prevents DevExtreme template manager infinite loop
const renderProcessCellWrapper = ({ data }: { data: ManJbRoute }) => renderProcessCell(data);
const renderProductionCell = ({ value }: { value: string }) => (
  <div className="production-cell">{value}</div>
);
const renderCompletionCellWrapper = ({ value }: { value: string }) => renderCompletionCell(value);

export const WorkOrderTable = ({
  prodOrdNo,
  procLotNo,
  onSelectedRouteChange,
}: WorkOrderTableProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const { data, isFetching } = useManJbRouteList({
    prodOrdNo,
    procLotNo,
  });
  const routeList = data ?? EMPTY_ROUTE_LIST;
  // 고른 공정 — 작지번호와 함께 탭에 남긴다 (검수3 #29). 다른 작지를 불러오면 맞지 않아 첫 행으로
  const [selection, setSelection] = useTabState<{ prodOrdNo: string; rn: number } | null>(
    "routeSelection",
    null,
  );
  const selectedRowKey = selection?.prodOrdNo === prodOrdNo ? selection.rn : null;
  const notifiedRouteKeyRef = useRef<number | null | undefined>(undefined);
  const effectiveSelectedRowKey =
    selectedRowKey != null && routeList.some((row) => row.rn === selectedRowKey)
      ? selectedRowKey
      : routeList[0]?.rn ?? null;
  const selectedRoute = useMemo(
    () => routeList.find((row) => row.rn === effectiveSelectedRowKey) ?? null,
    [effectiveSelectedRowKey, routeList],
  );
  const selectedRowKeys = useMemo(
    () => effectiveSelectedRowKey != null ? [effectiveSelectedRowKey] : EMPTY_SELECTION,
    [effectiveSelectedRowKey],
  );

  useEffect(() => {
    const routeKey = effectiveSelectedRowKey;
    if (notifiedRouteKeyRef.current === routeKey) {
      return;
    }
    notifiedRouteKeyRef.current = routeKey;
    onSelectedRouteChange?.(selectedRoute);
  }, [effectiveSelectedRowKey, onSelectedRouteChange, selectedRoute]);

  useEffect(() => {
    notifiedRouteKeyRef.current = undefined;
  }, [prodOrdNo]);

  const handleSelectionChanged = (
    event: DataGridTypes.SelectionChangedEvent,
  ) => {
    const selectedKey = event.selectedRowKeys?.[0];
    if (typeof selectedKey === "number") {
      setSelection({ prodOrdNo, rn: selectedKey });
    }
  };

  return (
    <div className="work-order-table panel">
      {/* VER.3 [1402] (Figma 6128:61413): 리스트 헤더 — 제품목록 | 전체 N건 + 인쇄.
          작지번호는 화면 위 "작지번호:" 줄이 이미 보여 준다 */}
      <PanelHeader title="제품목록" count={routeList.length} />
      <DataGrid
        className="work-order-table__grid"
        ref={gridRef}
        dataSource={routeList}
        keyExpr={"rn"}
        width={"100%"}
        showBorders
        showColumnHeaders
        showColumnLines
        showRowLines
        allowColumnResizing
        onContextMenuPreparing={handleContextMenuPreparing}
        selectedRowKeys={selectedRowKeys}
        onSelectionChanged={handleSelectionChanged}
      >
        <LoadPanel enabled={isFetching} />
        <Selection mode="single" />
        {/* 순서 = 행 번호(rn) — 순번처럼 거를 값이 없어 필터를 끈다.
            필터 아이콘이 붙으면 좁은 칸에서 "순서" 글자가 가려졌다.
            폭은 시안 그대로 50 (Figma 6128:61602) */}
        <Column
          caption="순서"
          alignment="center"
          dataField="rn"
          width={50}
          allowHeaderFiltering={false}
        />
        {/* 폭 (시안 6128:61413): 순서 50 · 완료여부 200, 공정번호 · 생산구분은 남은 폭을 반씩
            (시안 155). 시안의 행 표시 칸 20 · 스크롤바 20 은 공통 작업으로 남긴다 */}
        {/* 공정번호는 가운데 — 시안 6128:61413, 검수3 #64 "공정번호 왼쪽으로 치우침" */}
        <Column
          caption="공정번호"
          alignment="center"
          dataField="routCd"
          cssClass="work-order-table__col-process"
          cellRender={renderProcessCellWrapper}
        />
        <Column
          caption="생산구분"
          alignment="center"
          dataField="prodClssNm"
          cssClass="work-order-table__col-production"
          cellRender={renderProductionCell}
        />
        <Column
          caption="완료여부"
          alignment="center"
          dataField="clzFlg"
          cellRender={renderCompletionCellWrapper}
          width={200}
        />
      </DataGrid>
    </div>
  );
};
