import {
  DataGrid,
  Column,
  Editing,
  LoadPanel,
  SearchPanel,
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
  DEFAULT_INAUD_CD,
  DEFAULT_LOC_CD,
  INAUD_TYPE_CLSS_TP_CD,
  INBOUND_CODE_PREFIX,
  WAREHOUSE_CLSS_TP_CD,
} from "../../model/constants";
import type { ItemManagementRow } from "../../model/types";
import "./styles.scss";

export type ItemManagementHandle = {
  addRow: () => void;
  deleteRow: () => void;
  save: () => Promise<void>;
};

type InconmingItemManagementProps = {
  /** 선택된 마스터의 수불번호. 없으면 안내 문구만 (유진선 2026-08-08) */
  insrlNo: string | null;
  /** 상세를 보여 줄 수 없을 때의 안내 — 없으면 "목록에서 항목을 선택해 주세요." */
  emptyText?: string;
  /** 마스터의 입고일자 — 새 행의 기본값 */
  receiptDate?: string;
  onDirtyChange?: (dirty: boolean) => void;
  onSelectionChange?: (hasSelection: boolean) => void;
};

type PendingChange = { key: string; data: Partial<ItemManagementRow> };

export const InconmingItemManagement = forwardRef<
  ItemManagementHandle,
  InconmingItemManagementProps
>((props, ref) => {
  const { insrlNo, emptyText, receiptDate, onDirtyChange, onSelectionChange } =
    props;
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const [searchVisible, setSearchVisible] = useState(false);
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

  // 입고 화면이라 `R` 로 시작하는 수불유형만 (정우현 2026-08-13)
  const typeOptions = useMemo(
    () =>
      toCodeOptions(
        (typeCodeQuery.data ?? []).filter((row) =>
          String(row.clssCd ?? "").startsWith(INBOUND_CODE_PREFIX),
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
        receiptDate: receiptDate ?? "",
        // 정우현 2026-08-13: 추가 시 기본값 RGM(기타입고) / 100(본사창고)
        acceptenceCd: DEFAULT_INAUD_CD,
        acceptenceType: "",
        warehouseCd: DEFAULT_LOC_CD,
        warehouse: "",
        productNumber: "",
        productName: "",
        standard: "",
        unit: "",
        quantity: 0,
        incomingItemNote: "",
      },
    ]);
    // 맨 아래에 붙은 새 행을 골라 첫 빈 필수 칸 — 품번(수불유형·창고는 기본값) — 을 연다 (10-07 Q4)
    setSelectedRowKeys([localId]);
    focusRow(localId, { select: false, edit: "productNumber" });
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

    await Promise.all([
      ...newRows.map((r) =>
        insertMutation.mutateAsync({
          insrlNo,
          inaudCd: r.acceptenceCd || DEFAULT_INAUD_CD,
          itmCd: r.productNumber,
          inaudQty: Number(r.quantity),
          locCd: r.warehouseCd || DEFAULT_LOC_CD,
          inaudRmk: r.incomingItemNote || undefined,
        }),
      ),
      ...editedRows.map((r) =>
        updateMutation.mutateAsync({
          insrlNo,
          insrlSeq: r.insrlSeq,
          inaudCd: r.acceptenceCd || DEFAULT_INAUD_CD,
          itmCd: r.productNumber,
          inaudQty: Number(r.quantity),
          locCd: r.warehouseCd || DEFAULT_LOC_CD,
          inaudRmk: r.incomingItemNote || undefined,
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
    <div className="other-items-detail panel panel--list">
      {/* 리스트 헤더 — 디테일 리스트: 제목 | 전체 N건 + 검색 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      {/* 제목은 옛 시안 [1602] 3865:46204 그대로 `입고 품목 관리` —
          [1601] `발주 정보 목록` → `발주 정보` 와 같은 정리 (#501) */}
      <PanelHeader
        title="입고 품목 관리"
        count={sourceRows.length}
        onSearch={() => setSearchVisible((prev) => !prev)}
        searchActive={searchVisible}
      />
      {!insrlNo && <SelectPrompt text={emptyText} />}
      {insrlNo && (
        <div className="table-wrapper">
          <DataGrid
            // 높이를 준다 — 없으면 행 높이만큼만 차지해 가로 스크롤바가 마지막 행 밑에 붙었다 (비어 있을 때만 패널을 채웠다)
            height="100%"
            className={searchVisible ? "grid--search-visible" : ""}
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
            <SearchPanel
              visible={searchVisible}
              width={220}
              placeholder="검색"
            />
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
              caption="입고일자*"
              dataField="receiptDate"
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
              alignment="center"
              minWidth={90}
              // 수량 공통 규칙 — 쉼표 · 칸 안 오른쪽 · 편집기도 쉼표 ([1600] · [1601] 과 같게).
              // 기타입고는 재고조정도 있어 0 미만 막기(min)는 걸지 않는다
              {...numberColumn("quantity")}
            />
            <Column
              caption="입고품목비고*"
              dataField="incomingItemNote"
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
