import {
  DataGrid,
  Column,
  Editing,
  LoadPanel,
  Selection,
} from "devextreme-react/data-grid";
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import { useIgsDetailListQuery } from "../../api";
import { mapDetailItemToRow } from "../../model/map";
import type { OrderInfoRow } from "../../model/types";
import "./styles.scss";

export type ShipmentSubjectHandle = {
  /** 체크했고 출고수량도 채운 행만 — 판매출고 등록 대상 */
  getRowsToShip: () => OrderInfoRow[];
  /** 체크한 행 수 — 아무것도 안 골랐을 때와 수량이 빈 때를 구분한다 */
  getSelectedCount: () => number;
  /** 등록 후 편집 상태를 비운다 */
  reset: () => void;
};

type ShipmentSubjectProps = {
  /** 고른 수주번호. 없으면 안내 문구만 */
  slRlseNo: string | null;
  onDirtyChange?: (dirty: boolean) => void;
};

type PendingChange = { key: string; data: Partial<OrderInfoRow> };

/** 출고수량 편집기 — 쉼표 표시 + 음수 막기. 렌더마다 새로 만들면 편집기가 닫힌다 */
const QUANTITY_EDITOR = { ...numberColumn("quantity").editorOptions, min: 0 };

/**
 * 디테일 — 출고 대상 품목.
 * 문서 2026.08.21: 수주번호는 마스터에서 조회된 값(slRlseNo), 공정코드는
 * `999` 고정, 수정 가능한 것은 출고수량과 비고뿐이다.
 */
export const ShipmentSubject = forwardRef<
  ShipmentSubjectHandle,
  ShipmentSubjectProps
>(function ShipmentSubject({ slRlseNo, onDirtyChange }, ref) {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const [sourceRows, setSourceRows] = useState<OrderInfoRow[]>([]);
  const [editRowKey, setEditRowKey] = useState<string | null>(null);
  const [editingChanges, setEditingChanges] = useState<PendingChange[]>([]);
  const editingChangesRef = useRef<PendingChange[]>([]);
  // 하산 2026-08-26: 순번 앞에 체크박스 — 출고할 행을 직접 고른다
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([]);

  const listQuery = useIgsDetailListQuery(slRlseNo);

  useEffect(() => {
    gridRef.current?.instance()?.cancelEditData();
    editingChangesRef.current = [];
    setEditingChanges([]);
    setSelectedRowKeys([]);
    setSourceRows((listQuery.data ?? []).map(mapDetailItemToRow));
  }, [slRlseNo, listQuery.data, gridRef]);

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (listQuery.isFetching) {
      grid.beginCustomLoading("로딩 중...");
    } else {
      grid.endCustomLoading();
    }
    return () => grid.endCustomLoading();
  }, [gridRef, listQuery.isFetching]);

  useEffect(() => {
    onDirtyChange?.(editingChanges.length > 0);
  }, [editingChanges, onDirtyChange]);

  const mergedRow = (row: OrderInfoRow): OrderInfoRow => {
    const change = editingChangesRef.current.find((c) => c.key === row._localId);
    return change ? { ...row, ...change.data } : row;
  };

  useImperativeHandle(ref, () => ({
    getRowsToShip: () => {
      const grid = gridRef.current?.instance();
      // 편집 중인 셀 값을 changes 에 반영시킨다 (기타입고에서 겪은 문제)
      grid?.closeEditCell();
      const raw = (grid?.option("editing.changes") ?? []) as Array<{
        key: unknown;
        type: string;
        data: unknown;
      }>;
      if (raw.length) {
        editingChangesRef.current = raw
          .filter((c) => c.type === "update")
          .map((c) => ({
            key: String(c.key),
            data: (c.data ?? {}) as Partial<OrderInfoRow>,
          }));
      }
      const checked = new Set(selectedRowKeys);
      return sourceRows
        .filter((r) => checked.has(r._localId))
        .map(mergedRow)
        .filter((r) => Number(r.deliveryQuantity));
    },
    getSelectedCount: () => selectedRowKeys.length,
    reset: () => {
      gridRef.current?.instance()?.cancelEditData();
      editingChangesRef.current = [];
      setEditingChanges([]);
      setSelectedRowKeys([]);
    },
  }));

  return (
    <div className="shipment-subject panel">
      {/* VER.3 [1604]: 출고일자·판매출고 버튼은 리본의 판매출고 팝업으로 이동 */}
      <PanelHeader title="출고 대상 품목 목록" count={sourceRows.length} />
      {/* 수주를 안 고른 동안에도 표는 그대로 둔다 — 통째로 감추면 컬럼조차
          보이지 않아 "이게 표가 맞냐, 컬럼은 어디 갔냐" 는 말을 듣는다
          (2026-09-07 지적). [1603] 도 같은 이유로 #268 에서 고쳤다.
          안내 문구는 없애지 않고 빈 목록 문구로 옮긴다 — 컬럼은 보이면서
          무엇을 해야 하는지도 그대로 남는다.

          고른 뒤의 문구를 undefined 로 두면 전역 기본값(devextreme-defaults)
          으로 돌아갈 것 같지만, devextreme-react 가 undefined 를 그대로 넘겨
          defaultOptions 를 덮어쓴다 — 문구가 빈칸이 됐다 (2026-09-07 확인).
          조건부로 덮어쓸 때는 다른 화면들처럼 문구를 직접 적는다. */}
      {/* 고른 행이 없어 비어 있는 동안 빈 목록 아이콘을 ＋ 로 (overrides.scss) */}
      <div
        className={`table-wrapper${!slRlseNo ? " grid-awaiting-select" : ""}`}
      >
        <DataGrid
          height="100%"
          noDataText={
            slRlseNo ? "데이터가 없습니다." : "목록에서 항목을 선택해 주세요."
          }
          ref={gridRef}
          keyExpr={"_localId"}
          dataSource={sourceRows}
          selectedRowKeys={selectedRowKeys}
          onSelectionChanged={(e) =>
            setSelectedRowKeys(e.selectedRowKeys.map(String))
          }
          showBorders
          showColumnHeaders
          showColumnLines
          showRowLines
          allowColumnResizing
          onContextMenuPreparing={handleContextMenuPreparing}
          onOptionChanged={(e: { fullName?: string; value?: unknown }) => {
            if (e.fullName !== "editing.changes") return;
            const changes = Array.isArray(e.value) ? e.value : [];
            const next = (
              changes as Array<{ key: unknown; type: string; data: unknown }>
            )
              .filter((c) => c.type === "update")
              .map((c) => ({
                key: String(c.key),
                data: (c.data ?? {}) as Partial<OrderInfoRow>,
              }));
            editingChangesRef.current = next;
            setEditingChanges(next);
          }}
        >
          <LoadPanel enabled showIndicator showPane />
          {/* 하산 2026-08-26: 순번 컬럼 앞에 체크박스 컬럼 */}
          <Selection mode="multiple" showCheckBoxesMode="always" />
          {/* VER.3 템플릿의 체크 칸은 60 (DevExtreme 기본 70) */}
          <Column type="selection" width={60} />
          <Editing
            mode="batch"
            allowAdding={false}
            allowDeleting={false}
            allowUpdating
            startEditAction="click"
            editRowKey={editRowKey}
            onEditRowKeyChange={setEditRowKey}
          />
          <Column
            caption="순번"
            dataField="turn"
            alignment="center"
            width={80}
            allowEditing={false}
          />
          <Column
            caption="품번"
            dataField="productNumber"
            alignment="center"
            minWidth={110}
            allowEditing={false}
          />
          <Column
            caption="품명"
            dataField="productName"
            alignment="center"
            minWidth={120}
            allowEditing={false}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="규격"
            dataField="standard"
            alignment="center"
            minWidth={100}
            allowEditing={false}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="단위"
            dataField="unit"
            alignment="center"
            width={80}
            allowEditing={false}
          />
          <Column
            caption="수주수량"
            dataField="orderQuantity"
            minWidth={100}
            allowEditing={false}
            {...numberColumn("quantity")}
          />
          <Column
            caption="잔량"
            dataField="remainingAmount"
            minWidth={100}
            allowEditing={false}
            {...numberColumn("quantity")}
          />
          {/* 문서 2026.08.21: 수정 가능한 것은 출고수량과 비고뿐 */}
          <Column
            caption="출고수량"
            dataField="deliveryQuantity"
            minWidth={100}
            {...numberColumn("quantity")}
            editorOptions={QUANTITY_EDITOR}
          />
          <Column
            caption="비고"
            dataField="note"
            alignment="center"
            minWidth={120}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
        </DataGrid>
      </div>
    </div>
  );
});
