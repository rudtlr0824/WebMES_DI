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
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import dayjs from "dayjs";
import { toast } from "sonner";
import { useExportAsDocs } from "@/features/export-docs";
import {
  CodeSelectBox,
  ConfirmPopup,
  PanelHeader,
  numberColumn,
  toItemOptions,
  type CodeOption,
} from "@/shared";
import { extractApiErrorMessage } from "@/shared/lib";
import { useComboList } from "@/entities/combo/api";
import {
  useDeleteIgfMutation,
  useIgfListQuery,
  useInsertIgfMutation,
  useUpdateIgfMutation,
} from "../../api";
import { mapIgfItemToRow } from "../../model/map";
import type { DisbursementRow, RequirementRow } from "../../model/types";

/** 스웨거 예시의 고정값 — 사업장 코드 */
const AREA_CD = "001";

/** 불출수량 편집기 — 쉼표 표시 + 음수 막기. 렌더마다 새로 만들면 편집기가 닫힌다 */
const QUANTITY_EDITOR = { ...numberColumn("quantity").editorOptions, min: 0 };

export type DisbursementListHandle = {
  /** 하단에서 고른 BOM 자품목을 상단으로 올린다 (문서 2026.08.21) */
  addFromRequirement: (row: RequirementRow) => void;
  /** 리본 `추가` — 빈 행 하나 (2-test) */
  addEmptyRow: () => void;
  deleteRow: () => void;
  /** 실제로 저장했으면 true — 저장할 것이 없거나 필수 칸이 비면 false */
  save: () => Promise<boolean>;
};

type DisbursementListProps = {
  /** 고른 작업지시. 없으면 안내 문구만 */
  lotDivNo: string | null;
  lotDivSeq: number | null;
  /** 행을 추가할 때의 기본값 — 출고일자(오늘)·창고(본사창고) */
  deliveryDate: string;
  warehouseCd: string;
  /** 창고 콤보 (`L-100`) */
  warehouseOptions: CodeOption[];
  warehouseLoading?: boolean;
  /** 조회단 `검색` — 목록을 화면에서 거른다 */
  searchText?: string;
  onDirtyChange?: (dirty: boolean) => void;
  onSelectionChange?: (hasSelection: boolean) => void;
};

type PendingChange = { key: string; data: Partial<DisbursementRow> };

/** 출고일자 칸은 날짜 편집기라 Date 로 돌아올 수 있다 — 저장은 `YYYY-MM-DD` */
const toYmd = (value: unknown): string =>
  value ? dayjs(value as string | Date).format("YYYY-MM-DD") : "";

/** 비어 있는 필수 칸의 이름 (비고 빼고 전부 필수) */
/** 필수 칸 이름 → 그 칸의 dataField (저장을 막은 칸에 커서를 둔다) */
const REQUIRED_FIELD_COLUMNS: Record<string, string> = {
  출고일자: "deliveryDate",
  창고: "warehouse",
  품번: "productNumber",
  불출수량: "quantityIssued",
};

const missingRequiredFields = (row: DisbursementRow): string[] => {
  const missing: string[] = [];
  if (!toYmd(row.deliveryDate)) missing.push("출고일자");
  if (!String(row.warehouseCd ?? "").trim()) missing.push("창고");
  if (!String(row.productNumber ?? "").trim()) missing.push("품번");
  if (!(Number(row.quantityIssued) > 0)) missing.push("불출수량");
  return missing;
};

/** 필수 칸 이름 → dataField */
const REQUIRED_FIELD_OF: Record<string, keyof DisbursementRow> = {
  출고일자: "deliveryDate",
  창고: "warehouse",
  품번: "productNumber",
  불출수량: "quantityIssued",
};

export const DisbursementList = forwardRef<
  DisbursementListHandle,
  DisbursementListProps
>(function DisbursementList(
  {
    lotDivNo,
    lotDivSeq,
    deliveryDate,
    warehouseCd,
    warehouseOptions,
    warehouseLoading = false,
    searchText = "",
    onDirtyChange,
    onSelectionChange,
  },
  ref,
) {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const [sourceRows, setSourceRows] = useState<DisbursementRow[]>([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([]);
  const [editRowKey, setEditRowKey] = useState<string | null>(null);
  const [editingChanges, setEditingChanges] = useState<PendingChange[]>([]);
  /** 저장이 막힌 행의 빈 필수 칸을 빨갛게 */
  const [showRequiredErrors, setShowRequiredErrors] = useState(false);
  const editingChangesRef = useRef<PendingChange[]>([]);
  const prevLotRef = useRef<string | null | undefined>(undefined);

  const listQuery = useIgfListQuery(lotDivNo);
  const itemQuery = useComboList();
  const insertMutation = useInsertIgfMutation();
  const updateMutation = useUpdateIgfMutation();
  const deleteMutation = useDeleteIgfMutation();

  // 품번 콤보 — 분류 · 규격도 컬럼으로 (검수3 #70)
  const itemOptions = useMemo(() => toItemOptions(itemQuery.data), [itemQuery.data]);
  const itemByCode = useMemo(
    () => new Map((itemQuery.data ?? []).map((i) => [i.itmCd, i])),
    [itemQuery.data],
  );
  const warehouseNameOf = (code: string) =>
    warehouseOptions.find((o) => o.code === code)?.name ?? "";

  // 작업지시가 바뀌면 편집 중이던 내용은 버리고 새로 받는다
  useEffect(() => {
    const lotChanged = lotDivNo !== prevLotRef.current;
    prevLotRef.current = lotDivNo;

    if (lotChanged) {
      gridRef.current?.instance()?.cancelEditData();
      editingChangesRef.current = [];
      setEditingChanges([]);
      setSelectedRowKeys([]);
      setShowRequiredErrors(false);
      setSourceRows((listQuery.data ?? []).map(mapIgfItemToRow));
      return;
    }

    setSourceRows((prev) => {
      if (prev.some((r) => r.isNew)) return prev;
      return (listQuery.data ?? []).map(mapIgfItemToRow);
    });
  }, [lotDivNo, listQuery.data, gridRef]);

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

  /** 조회단 검색어는 화면에서 거른다 — 지우면 원래 목록으로 돌아온다 */
  const visibleRows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    if (!term) return sourceRows;
    return sourceRows.filter((row) =>
      [
        row.deliveryDate,
        row.warehouse,
        row.productNumber,
        row.productName,
        row.standard,
        row.note,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [sourceRows, searchText]);

  // 추가·저장한 행까지 스크롤한다 (2026-10-02 회의: 행이 많으면 저장한 행을
  // 찾을 수 없었다). 선택은 이 화면이 `selectedRowKeys` 로 쥐고 있어 직접 맞춘다.
  const { focusRow, onContentReady } = useGridRowFocus(gridRef);
  const focusKey = (key: string, edit?: string) => {
    setSelectedRowKeys([key]);
    focusRow(key, { select: false, edit });
  };

  const isDirty = sourceRows.some((r) => r.isNew) || editingChanges.length > 0;

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    onSelectionChange?.(selectedRowKeys.length > 0);
  }, [selectedRowKeys, onSelectionChange]);

  const mergedRow = (row: DisbursementRow): DisbursementRow => {
    const change = editingChangesRef.current.find((c) => c.key === row._localId);
    return change ? { ...row, ...change.data } : row;
  };

  /** 새 행 — 출고일자·창고는 기본값(오늘·본사창고)으로 두고 행에서 고친다 */
  const pushNewRow = (
    item: Pick<DisbursementRow, "productNumber" | "productName" | "standard">,
  ) => {
    const localId = `new::${sourceRows.length}::${sourceRows.filter((r) => r.isNew).length}`;
    setSourceRows((prev) => [
      ...prev,
      {
        _localId: localId,
        isNew: true,
        insrlNo: "",
        insrlSeq: "",
        turn: String(prev.length + 1),
        deliveryDate,
        warehouseCd,
        warehouse: warehouseNameOf(warehouseCd),
        ...item,
        quantityIssued: 0,
        note: "",
      },
    ]);
    // 목록 맨 아래에 붙으므로 그 행까지 내려가, 입력할 칸을 연다 (10-07 Q4)
    // — 빈 행이면 품번, 품목을 골라 넣은 행이면 불출수량
    focusKey(localId, item.productNumber ? "quantityIssued" : "productNumber");
  };

  const handleAddFromRequirement = (source: RequirementRow) => {
    if (!lotDivNo) return;
    pushNewRow({
      productNumber: source.productNumber,
      productName: source.productName,
      standard: source.standard,
    });
  };

  // 2-test "상단의 추가시에 빈칸 한행이 추가되어야함"
  const handleAddEmptyRow = () => {
    if (!lotDivNo) return;
    pushNewRow({ productNumber: "", productName: "", standard: "" });
  };

  /** 저장된 행을 지우기 전에 묻는다 — 서버에서 바로 지워져 되돌릴 수 없다 (검수3 #85) */
  const [pendingDelete, setPendingDelete] = useState<DisbursementRow | null>(
    null,
  );

  const handleDeleteRow = () => {
    const key = selectedRowKeys[0];
    if (!key) return;
    const row = sourceRows.find((r) => r._localId === key);
    if (!row) return;

    if (row.isNew) {
      // 저장 전 행이라 서버에 없다 — 묻지 않고 화면에서만 뺀다
      setSourceRows((prev) => prev.filter((r) => r._localId !== key));
      editingChangesRef.current = editingChangesRef.current.filter(
        (c) => c.key !== key,
      );
      setEditingChanges(editingChangesRef.current);
      setSelectedRowKeys([]);
      return;
    }
    setPendingDelete(row);
  };

  const confirmDeleteRow = () => {
    const row = pendingDelete;
    if (!row) return;
    deleteMutation.mutate(
      { insrlNo: row.insrlNo, insrlSeq: row.insrlSeq },
      {
        onSuccess: () => {
          toast.success("삭제되었습니다.");
          setSelectedRowKeys([]);
        },
        onError: (error) =>
          toast.error(extractApiErrorMessage(error, "삭제에 실패했습니다.")),
        onSettled: () => setPendingDelete(null),
      },
    );
  };

  const handleSave = async (): Promise<boolean> => {
    if (!lotDivNo || lotDivSeq === null) return false;
    const grid = gridRef.current?.instance();
    // 편집 중인 셀 값을 changes 에 반영시킨다 (기타입고에서 겪은 문제)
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
            data: (c.data ?? {}) as Partial<DisbursementRow>,
          }))
      : editingChangesRef.current;
    editingChangesRef.current = pending;

    const newRows = sourceRows.filter((r) => r.isNew).map(mergedRow);
    const editedRows = pending
      .map((c) => sourceRows.find((r) => r._localId === c.key))
      .filter((r): r is DisbursementRow => Boolean(r) && !r!.isNew)
      .map(mergedRow);

    if (newRows.length === 0 && editedRows.length === 0) return false;
    const knownIds = new Set(
      sourceRows.filter((r) => !r.isNew).map((r) => r._localId),
    );

    // 2-test "마스터 필수값 - 비고 빼고 다" — 출고일자·창고·품번·불출수량
    const invalid = [...newRows, ...editedRows].find(
      (r) => missingRequiredFields(r).length > 0,
    );
    if (invalid) {
      setShowRequiredErrors(true);
      gridRef.current?.instance()?.repaint();
      const missing = missingRequiredFields(invalid);
      toast.warning(`${missing.join(", ")}은(는) 필수 항목입니다`);
      focusKey(invalid._localId, REQUIRED_FIELD_COLUMNS[missing[0]]);
      return false;
    }

    await Promise.all([
      ...newRows.map((r) =>
        insertMutation.mutateAsync({
          areaCd: AREA_CD,
          inaudDt: toYmd(r.deliveryDate),
          locCd: r.warehouseCd,
          itmCd: r.productNumber,
          inaudQty: Number(r.quantityIssued),
          ordNo: lotDivNo,
          ordSeq: lotDivSeq,
          lotDivNo,
          inaudRmk: r.note || undefined,
        }),
      ),
      ...editedRows.map((r) =>
        updateMutation.mutateAsync({
          insrlNo: r.insrlNo,
          insrlSeq: r.insrlSeq,
          inaudDt: toYmd(r.deliveryDate),
          locCd: r.warehouseCd,
          itmCd: r.productNumber,
          inaudQty: Number(r.quantityIssued),
          inaudRmk: r.note || undefined,
        }),
      ),
    ]);

    gridRef.current?.instance()?.cancelEditData();
    editingChangesRef.current = [];
    setEditingChanges([]);
    setShowRequiredErrors(false);
    // 저장한 행을 서버 목록으로 바꿔 끼운다. 예전엔 새 행만 걷어 내고 목록이
    // 다시 오기를 기다렸는데, 목록이 먼저 도착하면(아직 새 행이 있어 무시됨)
    // 방금 저장한 행이 화면에서 사라진 채로 남았다
    const fresh = await listQuery.refetch();
    const freshRows = (fresh.data ?? []).map(mapIgfItemToRow);
    setSourceRows(freshRows);
    // 저장한 행을 다시 골라 보여 준다 — 새 행은 서버 번호로 바뀌므로 처음 보는
    // 행 중 마지막, 아니면 고친 행(선택 중이던 행 우선)
    const created = freshRows.filter((r) => !knownIds.has(r._localId)).pop();
    const edited =
      editedRows.find((r) => r._localId === selectedRowKeys[0]) ??
      editedRows[editedRows.length - 1];
    const target = created?._localId ?? edited?._localId;
    if (target) focusKey(target);
    return true;
  };

  useImperativeHandle(ref, () => ({
    addFromRequirement: handleAddFromRequirement,
    addEmptyRow: handleAddEmptyRow,
    deleteRow: handleDeleteRow,
    save: handleSave,
  }));

  return (
    <div className="disbursement-list panel">
      {/* 시안 6547:67425 — 제목은 `생산불출 목록` */}
      <PanelHeader title="생산불출 목록" count={visibleRows.length} />
      {/* 작업지시가 아직 안 골라졌어도 표는 그대로 둔다 — 이 목록은 마스터 행이
          아니라 조회단 `작업지시` 로 걸러지는 목록이라, 조건이 비었다고 해서
          표를 통째로 감추면 화면이 비어 보인다 (2026-09-07 지적: "우리 쪽은
          아무것도 없는데 시안에는 컬럼이 있다"). 시안 6547:67436 도 머리글이
          있는 표다. 빈 목록은 전역 `noDataText` 가 안내한다. */}
      <div className="table-wrapper">
        <DataGrid
          height="100%"
          ref={gridRef}
          keyExpr={"_localId"}
          onContentReady={onContentReady}
          dataSource={visibleRows}
          showBorders
          showColumnHeaders
          showColumnLines
          showRowLines
          allowColumnResizing
          selectedRowKeys={selectedRowKeys}
          selection={{ mode: "single" }}
          // onRowClick 은 고치는 칸을 누르면 오지 않아 onCellClick 으로 받는다 — 예전에는
          // 편집은 누른 행에서 열리는데 선택은 앞의 행에 남았다 (2026-12-03 점검)
          onCellClick={(e) => {
            if (e.rowType !== "data" || e.key == null) return;
            setSelectedRowKeys([String(e.key)]);
          }}
          onContextMenuPreparing={handleContextMenuPreparing}
          onCellPrepared={(e) => {
            if (e.rowType !== "data" || !e.data || !e.column.dataField) return;
            const missing = showRequiredErrors
              ? missingRequiredFields(mergedRow(e.data as DisbursementRow)).map(
                  (n) => REQUIRED_FIELD_OF[n],
                )
              : [];
            e.cellElement.classList.toggle(
              "cell-state--required-error",
              missing.includes(e.column.dataField as keyof DisbursementRow),
            );
          }}
          onOptionChanged={(e: { fullName?: string; value?: unknown }) => {
            if (e.fullName !== "editing.changes") return;
            const changes = Array.isArray(e.value) ? e.value : [];
            const next = (
              changes as Array<{ key: unknown; type: string; data: unknown }>
            )
              .filter((c) => c.type === "update")
              .map((c) => ({
                key: String(c.key),
                data: (c.data ?? {}) as Partial<DisbursementRow>,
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
          {/* 2-test: 출고일자·창고·품번·불출수량·비고를 고칠 수 있고, 비고를
              뺀 나머지는 필수 (머리글 `*`).
              10-07 테스트: 품명·규격도 머리글에 `*` — 둘 다 품번을 고르면
              따라 채워지는 칸이라 저장 검사는 품번으로 충분하다 (규격이 빈
              품목도 많아 규격을 따로 검사하면 저장이 막힌다) */}
          {/* 60 이면 머리글이 `순` 으로 잘린다 — 컬럼을 넓히면 그제야 다 보인다는
              지적(하산 2026-09-07). 캡션 옆에 헤더 필터 아이콘이 함께 들어가서
              자리가 모자란다. 같은 증상을 고친 #243·#266 과 같은 80 으로 맞춘다 */}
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
            minWidth={120}
            dataType="date"
            format="yyyy-MM-dd"
            editorOptions={{ dateSerializationFormat: "yyyy-MM-dd" }}
          />
          <Column
            caption="창고*"
            dataField="warehouse"
            alignment="center"
            minWidth={110}
            // 화면에는 이름, 저장에는 코드 — 고르면 둘 다 바꾼다
            setCellValue={(newData, value) => {
              const code = String(value ?? "");
              newData.warehouseCd = code;
              newData.warehouse = warehouseNameOf(code);
            }}
            editCellRender={(cell) => (
              <CodeSelectBox
                data={warehouseOptions}
                value={String(
                  (cell.data as DisbursementRow | undefined)?.warehouseCd ?? "",
                )}
                onChange={(v) => {
                  cell.setValue(v);
                  cell.component.closeEditCell();
                }}
                autoOpen
                loading={warehouseLoading}
              />
            )}
          />
          <Column
            caption="품번*"
            dataField="productNumber"
            alignment="center"
            minWidth={110}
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
            caption="품명*"
            dataField="productName"
            alignment="center"
            minWidth={130}
            allowEditing={false}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="규격*"
            dataField="standard"
            alignment="center"
            minWidth={100}
            allowEditing={false}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="불출수량*"
            dataField="quantityIssued"
            minWidth={90}
            {...numberColumn("quantity")}
            editorOptions={QUANTITY_EDITOR}
          />
          <Column
            caption="비고"
            dataField="note"
            alignment="center"
            minWidth={140}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
        </DataGrid>
      </div>
      {pendingDelete && (
        <ConfirmPopup
          isOpen
          btnCount="double"
          text={`품번 ${pendingDelete.productNumber} 불출을 삭제하시겠습니까?`}
          okText="삭제"
          cancelText="취소"
          confirmDisabled={deleteMutation.isPending}
          cancelDisabled={deleteMutation.isPending}
          onConfirm={confirmDeleteRow}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </div>
  );
});
