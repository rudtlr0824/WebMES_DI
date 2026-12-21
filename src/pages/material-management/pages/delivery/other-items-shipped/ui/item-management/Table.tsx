import {
  DataGrid,
  Column,
  Editing,
  LoadPanel,
} from "devextreme-react/data-grid";
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import { useExportAsDocs } from "@/features/export-docs";
import {
  CodeSelectBox,
  PanelHeader,
  SelectPrompt,
  numberColumn,
  toCodeOptions,
  toItemOptions,
} from "@/shared";
import { useSysCodeByClass } from "@/entities/sys-code";
import { useComboList } from "@/entities/combo/api";
import {
  useDeleteInaudDtlMutation,
  useInaudDtlListQuery,
  useInsertInaudDtlMutation,
  useUpdateInaudDtlMutation,
} from "@/entities/inaud";
import { mapDtlItemToRow } from "../../model/map";
import {
  DEFAULT_LOC_CD,
  INAUD_TYPE_CLSS_TP_CD,
  OUTBOUND_CODE_PREFIX,
  WAREHOUSE_CLSS_TP_CD,
} from "../../model/constants";
import type { ItemManagementRow } from "../../model/types";
import "./styles.scss";

export type ItemManagementHandle = {
  addRow: () => void;
  deleteRow: () => void;
  save: () => Promise<void>;
};

type DeliveryItemManagementProps = {
  /** 선택된 마스터의 수불번호. 없으면 안내 문구만 (유진선 2026-08-08) */
  insrlNo: string | null;
  /** 마스터의 출고일자 — 새 행의 기본값 */
  deliveryDate?: string;
  onDirtyChange?: (dirty: boolean) => void;
  onSelectionChange?: (hasSelection: boolean) => void;
};

type PendingChange = { key: string; data: Partial<ItemManagementRow> };

export const DeliveryItemManagement = forwardRef<
  ItemManagementHandle,
  DeliveryItemManagementProps
>(({ insrlNo, deliveryDate, onDirtyChange, onSelectionChange }, ref) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const [sourceRows, setSourceRows] = useState<ItemManagementRow[]>([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([]);
  const [editRowKey, setEditRowKey] = useState<string | null>(null);
  const [editingChanges, setEditingChanges] = useState<PendingChange[]>([]);
  const editingChangesRef = useRef<PendingChange[]>([]);
  const prevInsrlNoRef = useRef<string | null | undefined>(undefined);

  const listQuery = useInaudDtlListQuery(insrlNo);
  const typeCodeQuery = useSysCodeByClass(INAUD_TYPE_CLSS_TP_CD);
  const warehouseCodeQuery = useSysCodeByClass(WAREHOUSE_CLSS_TP_CD);
  const itemQuery = useComboList();

  const insertMutation = useInsertInaudDtlMutation();
  const updateMutation = useUpdateInaudDtlMutation();
  const deleteMutation = useDeleteInaudDtlMutation();

  // 출고 화면이라 `I` 로 시작하는 수불유형만 (정우현 2026-08-13)
  const typeOptions = useMemo(
    () =>
      toCodeOptions(
        (typeCodeQuery.data ?? []).filter((row) =>
          String(row.clssCd ?? "").startsWith(OUTBOUND_CODE_PREFIX),
        ),
        { code: "clssCd", name: "clssDesc" },
      ),
    [typeCodeQuery.data],
  );
  const typeNameByCode = useMemo(
    () => new Map(typeOptions.map((o) => [o.code, o.name])),
    [typeOptions],
  );

  const warehouseOptions = useMemo(
    () =>
      toCodeOptions(warehouseCodeQuery.data, {
        code: "clssCd",
        name: "clssDesc",
      }),
    [warehouseCodeQuery.data],
  );
  const warehouseNameByCode = useMemo(
    () => new Map(warehouseOptions.map((o) => [o.code, o.name])),
    [warehouseOptions],
  );

  // 품번 콤보 — 분류 · 규격도 컬럼으로 (검수3 #70)
  const itemOptions = useMemo(() => toItemOptions(itemQuery.data), [itemQuery.data]);
  const itemByCode = useMemo(
    () => new Map((itemQuery.data ?? []).map((i) => [i.itmCd, i])),
    [itemQuery.data],
  );

  // 마스터가 바뀌면 편집 중이던 내용은 버리고 새로 받는다
  useEffect(() => {
    const masterChanged = insrlNo !== prevInsrlNoRef.current;
    prevInsrlNoRef.current = insrlNo;

    if (masterChanged) {
      gridRef.current?.instance()?.cancelEditData();
      editingChangesRef.current = [];
      setEditingChanges([]);
      setSelectedRowKeys([]);
      setSourceRows((listQuery.data ?? []).map(mapDtlItemToRow));
      return;
    }

    setSourceRows((prev) => {
      if (prev.some((r) => r.isNew)) return prev;
      return (listQuery.data ?? []).map(mapDtlItemToRow);
    });
  }, [insrlNo, listQuery.data, gridRef]);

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

  const isDirty = sourceRows.some((r) => r.isNew) || editingChanges.length > 0;

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    onSelectionChange?.(selectedRowKeys.length > 0);
  }, [selectedRowKeys, onSelectionChange]);

  const mergedRow = (row: ItemManagementRow): ItemManagementRow => {
    const change = editingChangesRef.current.find(
      (c) => c.key === row._localId,
    );
    return change ? { ...row, ...change.data } : row;
  };

  // 선택은 화면이 prop 으로 쥐고 있어 스크롤·칸 열기만 맡긴다
  const { focusRow, onContentReady } = useGridRowFocus(gridRef);

  const handleAddRow = () => {
    if (!insrlNo) return;
    const localId = `new::${sourceRows.length}::${sourceRows.filter((r) => r.isNew).length}`;
    setSourceRows((prev) => [
      ...prev,
      {
        _localId: localId,
        isNew: true,
        insrlSeq: 0,
        turn: String(prev.length + 1),
        deliveryDate: deliveryDate ?? "",
        // 창고 기본값만 둔다 — 출고의 기본 수불유형은 아직 지정받지 못해
        // 사용자가 직접 고르게 하고, 저장할 때 필수로 확인한다
        acceptenceCd: "",
        acceptenceType: "",
        warehouseCd: DEFAULT_LOC_CD,
        warehouse: "",
        productNumber: "",
        productName: "",
        standard: "",
        unit: "",
        quantity: 0,
        shipmentItemNote: "",
      },
    ]);
    // 맨 아래에 붙은 새 행을 골라 첫 빈 필수 칸 — 수불유형(기본값 없음) — 을 연다 (10-07 Q4)
    setSelectedRowKeys([localId]);
    focusRow(localId, { select: false, edit: "acceptenceCd" });
  };

  const handleDeleteRow = () => {
    const key = selectedRowKeys[0];
    if (!key || !insrlNo) return;
    const row = sourceRows.find((r) => r._localId === key);
    if (!row) return;

    if (row.isNew) {
      setSourceRows((prev) => prev.filter((r) => r._localId !== key));
      editingChangesRef.current = editingChangesRef.current.filter(
        (c) => c.key !== key,
      );
      setEditingChanges(editingChangesRef.current);
    } else {
      deleteMutation.mutate({ insrlNo, insrlSeq: row.insrlSeq });
    }
    setSelectedRowKeys([]);
  };

  const handleSave = async () => {
    if (!insrlNo) return;
    const grid = gridRef.current?.instance();
    // 편집 중인 셀 값을 changes 에 반영시킨다. saveEditData 는 changes 를 비워
    // 수정분을 읽을 수 없게 만든다 (저장했다고 나오면서 요청이 안 나갔었음)
    grid?.closeEditCell();
    const raw = (grid?.option("editing.changes") ?? []) as Array<{
      key: unknown;
      type: string;
      data: unknown;
    }>;
    const pending = raw.length
      ? raw
          .filter((c) => c.type === "update")
          .map((c) => ({
            key: String(c.key),
            data: (c.data ?? {}) as Partial<ItemManagementRow>,
          }))
      : editingChangesRef.current;
    editingChangesRef.current = pending;

    const newRows = sourceRows.filter((r) => r.isNew).map(mergedRow);
    const editedRows = pending
      .map((c) => sourceRows.find((r) => r._localId === c.key))
      .filter((r): r is ItemManagementRow => Boolean(r) && !r!.isNew)
      .map(mergedRow);

    const invalid = [...newRows, ...editedRows].find(
      (r) => !r.productNumber.trim() || !Number(r.quantity),
    );
    if (invalid) {
      toast.warning("품번과 수량은 필수 항목입니다");
      focusRow(invalid._localId, {
        select: false,
        edit: invalid.productNumber.trim() ? "quantity" : "productNumber",
      });
      return;
    }

    const missingType = [...newRows, ...editedRows].find(
      (r) => !r.acceptenceCd.trim(),
    );
    if (missingType) {
      toast.warning("수불유형은 필수 항목입니다");
      focusRow(missingType._localId, { select: false, edit: "acceptenceCd" });
      return;
    }

    await Promise.all([
      ...newRows.map((r) =>
        insertMutation.mutateAsync({
          insrlNo,
          inaudCd: r.acceptenceCd,
          itmCd: r.productNumber,
          inaudQty: Number(r.quantity),
          locCd: r.warehouseCd || DEFAULT_LOC_CD,
          inaudRmk: r.shipmentItemNote || undefined,
        }),
      ),
      ...editedRows.map((r) =>
        updateMutation.mutateAsync({
          insrlNo,
          insrlSeq: r.insrlSeq,
          inaudCd: r.acceptenceCd,
          itmCd: r.productNumber,
          inaudQty: Number(r.quantity),
          locCd: r.warehouseCd || DEFAULT_LOC_CD,
          inaudRmk: r.shipmentItemNote || undefined,
        }),
      ),
    ]);

    gridRef.current?.instance()?.cancelEditData();
    editingChangesRef.current = [];
    setEditingChanges([]);
    setSourceRows((prev) => prev.filter((r) => !r.isNew));
  };

  useImperativeHandle(ref, () => ({
    addRow: handleAddRow,
    deleteRow: handleDeleteRow,
    save: handleSave,
  }));

  return (
    <div className="other-items-shipped-detail panel panel--list">
      {/* 리스트 헤더 — 디테일 리스트: 제목 | 전체 N건 + 검색 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      {/* 제목은 옛 시안 [1605] 3868:25895 그대로 `출고 품목 관리` —
          [1602] 기타입고 `입고 품목 관리` 와 같은 정리 (#511).
          돋보기를 누르면 헤더에 검색칸이 열리고 이 표를 바로 거른다
          (PanelHeader 가 searchByText 로 처리 — 그리드 위 검색 줄은 없다) */}
      <PanelHeader
        title="출고 품목 관리"
        count={sourceRows.length}
        onSearch={() => {}}
      />
      {!insrlNo && <SelectPrompt />}
      {insrlNo && (
        <div className="table-wrapper">
          <DataGrid
            // 높이를 준다 — 없으면 행 높이만큼만 차지해 가로 스크롤바가 마지막 행 밑에 붙었다 (비어 있을 때만 패널을 채웠다)
            height="100%"
            ref={gridRef}
            keyExpr={"_localId"}
            onContentReady={onContentReady}
            dataSource={sourceRows}
            showBorders
            showColumnHeaders
            showColumnLines
            showRowLines
            allowColumnResizing
            selectedRowKeys={selectedRowKeys}
            selection={{ mode: "single" }}
            // batch 편집이 startEditAction="click" 이라 그리드 선택이 잡히지
            // 않고, 미저장 행은 스토어에 없어 selectRows 도 통하지 않는다 —
            // 클릭한 행을 그대로 기억한다 (수주등록에서 겪은 문제).
            // onRowClick 은 고치는 칸을 누르면 오지 않아 onCellClick 으로 받는다 — 예전에는
            // 편집은 누른 행에서 열리는데 선택은 앞의 행에 남았다 (2026-12-03 점검)
            onCellClick={(e) => {
              if (e.rowType !== "data" || e.key == null) return;
              setSelectedRowKeys([String(e.key)]);
            }}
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
                  data: (c.data ?? {}) as Partial<ItemManagementRow>,
                }));
              editingChangesRef.current = next;
              setEditingChanges(next);
            }}
          >
            <LoadPanel enabled showIndicator showPane />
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
              caption="출고일자*"
              dataField="deliveryDate"
              alignment="center"
              minWidth={110}
              dataType="date"
              format="yyyy-MM-dd"
            />
            <Column
              caption="수불유형*"
              dataField="acceptenceCd"
              alignment="center"
              minWidth={110}
              // 과거 데이터의 코드는 목록에 없을 수 있어 서버가 준 이름을
              // 먼저 쓰고, 그것도 없으면 코드를 그대로 보여준다
              cellRender={({ value, data }) => {
                const code = String(value ?? "");
                const row = data as ItemManagementRow;
                return (
                  <span>
                    {typeNameByCode.get(code) || row.acceptenceType || code}
                  </span>
                );
              }}
              editCellRender={(cell) => (
                <CodeSelectBox
                  data={typeOptions}
                  value={String(cell.value ?? "")}
                  onChange={(v) => {
                    cell.setValue(v);
                    cell.component.closeEditCell();
                  }}
                  autoOpen
                  loading={typeCodeQuery.isLoading}
                />
              )}
            />
            {/* 정우현 2026-08-13: dtl 에 창고 컬럼 추가 (추가 시 기본값 100 본사창고) */}
            <Column
              caption="창고*"
              dataField="warehouseCd"
              alignment="center"
              minWidth={110}
              cellRender={({ value, data }) => {
                const code = String(value ?? "");
                const row = data as ItemManagementRow;
                return (
                  <span>
                    {warehouseNameByCode.get(code) || row.warehouse || code}
                  </span>
                );
              }}
              editCellRender={(cell) => (
                <CodeSelectBox
                  data={warehouseOptions}
                  value={String(cell.value ?? "")}
                  onChange={(v) => {
                    cell.setValue(v);
                    cell.component.closeEditCell();
                  }}
                  autoOpen
                  loading={warehouseCodeQuery.isLoading}
                />
              )}
            />
            <Column
              caption="품번*"
              dataField="productNumber"
              alignment="center"
              minWidth={110}
              // 품번을 고르면 품명·규격이 함께 채워진다 (단위는 저장 후 서버가 준다)
              setCellValue={(newData, value) => {
                const code = String(value ?? "");
                newData.productNumber = code;
                const item = itemByCode.get(code);
                newData.productName = item?.itmNm ?? "";
                newData.standard = item?.itmSzNm ?? "";
              }}
              editCellRender={(cell) => (
                <CodeSelectBox
                  data={itemOptions}
                  value={String(cell.value ?? "")}
                  onChange={(v) => {
                    cell.setValue(v);
                    cell.component.closeEditCell();
                  }}
                  closedDisplay="code"
                  autoOpen
                  loading={itemQuery.isLoading}
                />
              )}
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
              caption="수량*"
              dataField="quantity"
              minWidth={90}
              // 수량 공통 규칙 — 쉼표 · 칸 안 오른쪽 · 편집기도 쉼표 ([1602] 와 같게).
              // 수불유형에 따라 조정 출고도 있어 0 미만 막기(min)는 걸지 않는다
              {...numberColumn("quantity")}
            />
            <Column
              caption="출고품목비고*"
              dataField="shipmentItemNote"
              alignment="center"
              minWidth={130}
              cellRender={({ value }) => (
                <div className="custom-table-cell left">{value}</div>
              )}
            />
          </DataGrid>
        </div>
      )}
    </div>
  );
});
