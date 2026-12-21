import {
  DataGrid,
  Column,
  Editing,
  LoadPanel,
  SearchPanel,
} from "devextreme-react/data-grid";
import { useRegisterRibbon } from "@/features/ribbon";
import { useExportAsDocs } from "@/features/export-docs";
import "./styles.scss";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Guid from "devextreme/core/guid";
import type {
  CellPreparedEvent,
  ColumnEditCellTemplateData,
} from "devextreme/ui/data_grid";
import type { OrderListItem, WorkOrderDtlGridRow } from "../../model/types";
import {
  useCreateProdOrderDtlMutation,
  useDeleteProdOrderDtlMutation,
  useUpdateProdOrderDtlMutation,
  useProdOrderDtlListQuery,
} from "../../api";
import {
  CodeSelectBox,
  ConfirmPopup,
  PanelHeader,
  numberColumn,
  toCodeOption,
  toCodeOptions,
} from "@/shared";
import { isSysUserGroup, useSysUserList } from "@/entities/sys-user";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import { extractApiErrorMessage } from "@/shared/lib";

type PopupType =
  | "initial"
  | "delete-ask"
  | "delete-done"
  | "save-done"
  | "save-error"
  | "message";

/**
 * 필수 칸 머리글 — 시안 [1401] 3820:49346 의 `*`. API(`/man/prod/order/dtl/create`)
 * 가 요구하는 지시일자 · 완료예상일자 · 담당자 · 수량에만 붙인다 (주야간은 비우면
 * 주간, 비고는 선택). `*` 는 [1105]·[1110] 처럼 글자와 같은 색 · 사이 4.
 * 머리글 함수는 모듈 상수로 둔다 — 렌더마다 새로 만들면 DevExtreme 가 컬럼을
 * 다시 짜면서 열려 있던 편집기를 닫는다 ([1500] 과 같은 이유)
 */
const requiredHeader = (caption: string) => (
  <span className="work-order-registration__required-header">
    {caption}
    <span aria-hidden>*</span>
  </span>
);
const planDateHeader = () => requiredHeader("지시일자");
const endDateHeader = () => requiredHeader("완료예상일자");
const workerHeader = () => requiredHeader("담당자");
const quantityHeader = () => requiredHeader("수량");

export type WorkOrderRegistrationTableProps = {
  selectedOrderLine: OrderListItem | null;
};

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * 입력한 값을 행의 칸에 옮긴다. DevExtreme `setCellValue` 는 (바뀔 값을 담는
 * newData, 입력값, 현재 행) 순서다 — 예전에 첫 인자를 행으로 보고 `isNew` 를
 * 확인해 아무 칸도 입력되지 않았다 (2-test "전체적으로 입력 안됨").
 * 저장된 행도 고칠 수 있다 — 수정 API 가 생겼다 (백엔드 D2, 2026-10-09).
 */
const setRowFields =
  <T,>(...fields: (keyof WorkOrderDtlGridRow)[]) =>
  (newData: Partial<WorkOrderDtlGridRow>, value: T) => {
    fields.forEach((field) => {
      (newData as Record<string, unknown>)[field] = value;
    });
  };

/**
 * 주야간 — D 주간 / N 야간, 새 행은 D (백엔드 답변 B3, 2026-10-08).
 * 예전에는 근무조 코드 M-004(100 주간조 / 200 야간조)를 보냈는데, 서버는
 * D/N 만 알아서 저장한 행이 모두 야간으로 나왔다 — 이 화면은 M-004 를 쓰지 않는다
 */
const SHIFT_OPTIONS = [toCodeOption("D", "주간"), toCodeOption("N", "야간")];
const DEFAULT_SHIFT = SHIFT_OPTIONS[0];

const nameOf = (options: { code: string; name: string }[], code: string) =>
  options.find((o) => o.code === code)?.name ?? "";

/*
 * 칸 그리기 · 값 넣기 · 그리드 옵션은 렌더마다 새로 만들지 않는다 — 고친 값이 들어가 다시
 * 렌더될 때 새 함수 · 객체면 DevExtreme 가 컬럼이 바뀐 줄 알고 표를 다시 그려, 방금 누른
 * 다음 칸의 편집기가 닫혔다 (검수3 #61 — 한 번 눌러 바로 고치기)
 */
const NO_PAGING = { enabled: false } as const;
const SINGLE_SELECTION = { mode: "single" } as const;
const renderLeftCell = ({ value }: { value?: string }) => (
  <div className="custom-table-cell left">{value}</div>
);
const setPlanDate = setRowFields<string>("prodPlnDt");
const setEndDate = setRowFields<string>("makeEndDt");
const setQuantity = setRowFields<number | null>("lotDivQty");
const setRemark = setRowFields<string>("mmRmk");
const shiftDisplay = (row: WorkOrderDtlGridRow) =>
  nameOf(SHIFT_OPTIONS, row.dyNgtFlg) || row.dyNgtNm;
const setShift = (newData: Partial<WorkOrderDtlGridRow>, value: unknown) => {
  const code = String(value ?? "");
  newData.dyNgtFlg = code;
  newData.dyNgtNm = nameOf(SHIFT_OPTIONS, code);
};
const renderShiftEditor = (cell: ColumnEditCellTemplateData<WorkOrderDtlGridRow>) => (
  <CodeSelectBox
    data={SHIFT_OPTIONS}
    value={String((cell.data as WorkOrderDtlGridRow | undefined)?.dyNgtFlg ?? "")}
    onChange={(v) => {
      cell.setValue(v);
      cell.component.closeEditCell();
    }}
    autoOpen
  />
);

export const WorkOrderRegistrationTable = ({
  selectedOrderLine,
}: WorkOrderRegistrationTableProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const [sourceRows, setSourceRows] = useState<WorkOrderDtlGridRow[]>([]);
  const [searchVisible, setSearchVisible] = useState(false);
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([]);
  const [editRowKey, setEditRowKey] = useState<string | null>(null);
  const [activeNewRowKey, setActiveNewRowKey] = useState<string | null>(null);
  const [hasPendingChanges, setHasPendingChanges] = useState(false);
  // 고친 칸 — 상태가 아니라 ref 로 든다. 상태로 두면 onCellPrepared 가 렌더마다 새 함수가 되고,
  // DevExtreme 는 onCellPrepared 가 바뀌면 표를 다시 그려(_invalidate) 방금 연 다음 칸의
  // 편집기를 닫았다 (검수3 #61)
  const editedCellsRef = useRef<Set<string>>(new Set());
  const [popupType, setPopupType] = useState<PopupType>("initial");
  const [popupMessage, setPopupMessage] = useState("");
  const selectedKeyRef = useRef<string | null>(null);

  const createMutation = useCreateProdOrderDtlMutation();
  const updateMutation = useUpdateProdOrderDtlMutation();
  const deleteMutation = useDeleteProdOrderDtlMutation();
  /**
   * 저장된 행에서 고친 칸 (행 id → 바뀐 칸). 배치 편집이라 저장을 누를 때
   * `onRowUpdating` 으로 들어온다 — 이 행들만 수정 API 로 보낸다
   */
  const rowChangesRef = useRef(new Map<string, Partial<WorkOrderDtlGridRow>>());

  /*
   * 2-test "작업지시목록 담당자, 주야간 콤보박스" — 둘 다 글자 입력칸이었다.
   * 담당자는 사용자(실적등록 작업자와 같은 목록), 주야간은 D/N (위 SHIFT_OPTIONS).
   * 화면에는 이름, 저장에는 코드가 간다.
   */
  const { data: sysUsers } = useSysUserList();
  const workerOptions = useMemo(
    () =>
      toCodeOptions(
        sysUsers?.filter((u) => !isSysUserGroup(u) && Boolean(u.usrId)),
        { code: "usrId", name: "usrN1stNm" },
      ),
    [sysUsers],
  );
  // 담당자 칸 — 사용자 목록이 바뀔 때만 새로 만든다
  const workerDisplay = useCallback(
    (row: WorkOrderDtlGridRow) =>
      nameOf(workerOptions, row.wrkManCd) || row.wrkManNm,
    [workerOptions],
  );
  const setWorker = useCallback(
    (newData: Partial<WorkOrderDtlGridRow>, value: unknown) => {
      const code = String(value ?? "");
      newData.wrkManCd = code;
      newData.wrkManNm = nameOf(workerOptions, code);
    },
    [workerOptions],
  );
  const renderWorkerEditor = useCallback(
    (cell: ColumnEditCellTemplateData<WorkOrderDtlGridRow>) => (
      <CodeSelectBox
        data={workerOptions}
        value={String(
          (cell.data as WorkOrderDtlGridRow | undefined)?.wrkManCd ?? "",
        )}
        onChange={(v) => {
          cell.setValue(v);
          cell.component.closeEditCell();
        }}
        autoOpen
      />
    ),
    [workerOptions],
  );

  const dtlParams = useMemo(() => {
    if (
      !selectedOrderLine ||
      selectedOrderLine.isNew ||
      !selectedOrderLine.slRlseNo?.trim()
    ) {
      return null;
    }
    const base = {
      sl_rlse_no: selectedOrderLine.slRlseNo.trim(),
      sl_rlse_seq: selectedOrderLine.slRlseSeq,
    };
    const cd = selectedOrderLine.chnlCd?.trim();
    return cd ? { ...base, chnl_cd: cd } : base;
  }, [selectedOrderLine]);

  const dtlQuery = useProdOrderDtlListQuery(dtlParams);

  // Clear bottom table when top selection changes.
  // 아래 효과보다 먼저 둔다 — 한 번 본 수주물품을 다시 고르면 작업지시가 이미 캐시에 있어
  // 두 효과가 같은 렌더에 돈다. 비우기가 뒤에 돌면 받은 목록을 지워 `데이터가 없습니다` 로
  // 남았다 (검수3 #63 "dtl 조회해오는거 어려움")
  useEffect(() => {
    rowChangesRef.current.clear();
    setSourceRows([]);
    setSelectedRowKeys([]);
    setEditRowKey(null);
    setActiveNewRowKey(null);
    setHasPendingChanges(false);
    editedCellsRef.current = new Set();
  }, [selectedOrderLine]);

  useEffect(() => {
    if (!dtlQuery.data) return;
    if (activeNewRowKey) return;
    setSourceRows(dtlQuery.data);
    setEditRowKey(null);
  }, [dtlQuery.data, activeNewRowKey]);

  const rows = useMemo(() => sourceRows, [sourceRows]);

  // 추가·저장한 작업지시를 선택하고 그 행까지 스크롤한다 (2026-10-02 회의)
  const { focusRow, onContentReady } =
    useGridRowFocus<WorkOrderDtlGridRow>(gridRef);

  useUnsavedChangesRegistration(hasPendingChanges || activeNewRowKey != null);

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (dtlQuery.isFetching) {
      grid.beginCustomLoading("로딩 중...");
    } else {
      grid.endCustomLoading();
    }
    return () => grid.endCustomLoading();
  }, [dtlQuery.isFetching, gridRef]);

  useEffect(() => {
    selectedKeyRef.current = selectedRowKeys[0] ?? null;
  }, [selectedRowKeys]);

  // 고친 칸 표시를 위해 표를 다시 그리지 않는다 — 고친 값이 들어가는 순간 다시 그리면 방금 누른
  // 다음 칸의 편집기가 닫혀 한 번 더 눌러야 했다 (검수3 #61). 저장 전 고친 칸은 DevExtreme 가
  // 붙이는 `dx-cell-modified` 로 같은 노란색이 된다 (grid-cell-states)

  const handleAdd = useCallback(() => {
    if (!selectedOrderLine) {
      setPopupMessage("수주 물품을 먼저 선택해주세요.");
      setPopupType("message");
      return;
    }

    const grid = gridRef.current?.instance();
    grid?.cancelEditData();
    setEditRowKey(null);
    editedCellsRef.current = new Set();

    if (activeNewRowKey) {
      focusRow(activeNewRowKey, { edit: "prodPlnDt" });
      return;
    }

    const today = todayStr();
    const key = new Guid().toString();
    setSourceRows((prev) => [
      ...prev,
      {
        id: key,
        lotDivNo: "",
        lotDivSeq: null,
        prodPlnDt: today,
        makeEndDt: today,
        itmCd: selectedOrderLine.productNumber,
        itmNm: selectedOrderLine.productName,
        itmSzNm: selectedOrderLine.standard,
        wrkManNm: "",
        wrkManCd: "",
        dyNgtNm: DEFAULT_SHIFT.name,
        dyNgtFlg: DEFAULT_SHIFT.code,
        lotDivQty: null,
        uomNm: selectedOrderLine.unit,
        mmRmk: "",
        isNew: true,
      },
    ]);
    setEditRowKey(key);
    setActiveNewRowKey(key);
    // 목록 맨 아래에 붙으므로 그 행까지 내려가 첫 입력 칸(지시일자)을 연다
    focusRow(key, { edit: "prodPlnDt" });
  }, [activeNewRowKey, gridRef, selectedOrderLine, focusRow]);

  const handleDelete = async (): Promise<boolean> => {
    if (selectedRowKeys.length === 0) {
      setPopupMessage("삭제할 행을 선택해주세요.");
      setPopupType("message");
      return false;
    }
    const key = String(selectedRowKeys[0]);
    const row = sourceRows.find((r) => r.id === key);
    if (!row) {
      setPopupMessage("선택한 행을 찾을 수 없습니다.");
      setPopupType("message");
      return false;
    }
    if (!row.isNew) {
      // 저장된 작업지시는 서버에서 지운다 (백엔드 D2, 2026-10-09)
      if (!row.lotDivNo || row.lotDivSeq == null) {
        setPopupMessage("작업지시번호를 확인할 수 없어 삭제할 수 없습니다.");
        setPopupType("message");
        return false;
      }
      try {
        await deleteMutation.mutateAsync({
          lot_div_no: row.lotDivNo,
          lot_div_seq: row.lotDivSeq,
        });
      } catch (error) {
        setPopupMessage(
          extractApiErrorMessage(error, "삭제에 실패했습니다. 다시 시도해주세요."),
        );
        setPopupType("message");
        return false;
      }
      rowChangesRef.current.delete(key);
      // 저장 안 한 새 행이 있으면 목록을 다시 덮지 않으므로 여기서도 뺀다
      setSourceRows((prev) => prev.filter((r) => r.id !== key));
      setSelectedRowKeys([]);
      setEditRowKey(null);
      return true;
    }
    setSourceRows((prev) => prev.filter((r) => r.id !== key));
    if (activeNewRowKey === key) setActiveNewRowKey(null);
    setSelectedRowKeys([]);
    setEditRowKey(null);
    return true;
  };

  const handleDeleteClick = () => {
    if (selectedRowKeys.length === 0) return;
    setPopupType("delete-ask");
  };

  const handleSave = async () => {
    if (!selectedOrderLine) return;

    const grid = gridRef.current?.instance();
    if (grid && typeof grid.hasEditData === "function" && grid.hasEditData()) {
      await grid.saveEditData();
    }

    const newRows = sourceRows.filter((r) => r.isNew);
    // 저장된 행 중 칸을 고친 것 — 현재 값에 바뀐 칸을 얹어 수정 API 로 보낸다
    const updatedRows = [...rowChangesRef.current.entries()]
      .map(([id, change]) => {
        const base = sourceRows.find((r) => r.id === id);
        return base && !base.isNew ? { ...base, ...change } : null;
      })
      .filter((r): r is WorkOrderDtlGridRow => r !== null);
    if (newRows.length === 0 && updatedRows.length === 0) return;
    // 서버가 LOT 번호를 매기므로, 재조회 뒤 처음 보는 LOT 이 방금 저장한 행이다
    const knownLots = new Set(
      sourceRows.filter((r) => !r.isNew).map((r) => r.lotDivNo),
    );

    try {
      await Promise.all(
        updatedRows.map((row) =>
          updateMutation.mutateAsync({
            lot_div_no: row.lotDivNo,
            lot_div_seq: row.lotDivSeq ?? 0,
            // 라우팅 보호 — 품목은 바꿀 수 없어 기존 값 그대로 보낸다
            itm_cd: row.itmCd,
            prod_pln_dt: row.prodPlnDt || todayStr(),
            make_end_dt: row.makeEndDt || todayStr(),
            lot_div_qty: row.lotDivQty ?? 0,
            wrk_man_cd: row.wrkManCd ?? "",
            mm_rmk: row.mmRmk ?? "",
            dyNgtFlg: row.dyNgtFlg || undefined,
          }),
        ),
      );
      rowChangesRef.current.clear();
      await Promise.all(
        newRows.map((row) =>
          createMutation.mutateAsync({
            sl_rlse_no: selectedOrderLine.slRlseNo,
            sl_rlse_seq: selectedOrderLine.slRlseSeq,
            itm_cd: row.itmCd,
            prod_pln_dt: row.prodPlnDt || todayStr(),
            make_end_dt: row.makeEndDt || todayStr(),
            lot_div_qty: row.lotDivQty ?? 0,
            mm_rmk: row.mmRmk ?? "",
            wrk_man_cd: row.wrkManCd ?? "",
            dyNgtFlg: row.dyNgtFlg || DEFAULT_SHIFT.code,
          }),
        ),
      );
      if (newRows.length > 0) {
        focusRow(
          (r: WorkOrderDtlGridRow) =>
            !r.isNew && Boolean(r.lotDivNo) && !knownLots.has(r.lotDivNo),
        );
      } else {
        // 고친 행은 다시 받아 온 목록에서 같은 작업지시를 다시 고른다
        const last = updatedRows[updatedRows.length - 1];
        focusRow(
          (r: WorkOrderDtlGridRow) =>
            r.lotDivNo === last.lotDivNo && r.lotDivSeq === last.lotDivSeq,
        );
      }
      setActiveNewRowKey(null);
      setEditRowKey(null);
      setHasPendingChanges(false);
      editedCellsRef.current = new Set();
      setPopupType("save-done");
    } catch (error) {
      setPopupMessage(extractApiErrorMessage(error, "저장에 실패했습니다. 다시 시도해주세요."));
      setPopupType("save-error");
    }
  };

  const selectedKey = selectedRowKeys[0] ?? null;
  // 고친 칸이나 새 행이 있으면 켠다 — 예전에는 행을 골라야만 켜져, 칸을 눌러 바로 고치면
  // (행 선택 없이 편집이 열린다) 저장할 수 없었다
  const isSaveDisabled =
    !(hasPendingChanges || activeNewRowKey != null) ||
    createMutation.isPending ||
    updateMutation.isPending;
  const isDeleteDisabled = selectedKey == null;

  // VER.3: 추가/삭제/인쇄/저장 버튼을 공통 리본으로 이전 (핸들러는 이 화면에 유지)
  useRegisterRibbon([
    { key: "add", onClick: handleAdd },
    { key: "delete", onClick: handleDeleteClick, disabled: isDeleteDisabled },
    { key: "print", onClick: () => window.print() },
    {
      key: "save",
      onClick: () => void handleSave(),
      disabled: isSaveDisabled,
    },
  ]);

  // 다른 행을 골라도 고친 칸은 그대로 둔다 — 한 번 눌러 바로 고치게 되면서(검수3 #61) 행을
  // 옮길 때마다 지우면 입력이 사라진다. 저장은 고친 행을 모두 함께 보낸다
  const handleSelectionChanged = useCallback(
    (e: { selectedRowKeys: unknown[] }) => {
      setSelectedRowKeys((e.selectedRowKeys ?? []) as string[]);
    },
    [],
  );

  const selectRow = (key: string) => {
    if (selectedKeyRef.current === key) return;
    setSelectedRowKeys([key]);
    gridRef.current?.instance().selectRows([key], false);
  };

  const handleRowClick = (e: { rowType?: string; key?: unknown }) => {
    if (e.rowType !== "data" || e.key == null) return;
    selectRow(String(e.key));
  };

  const handleCellPrepared = useCallback(
    (e: CellPreparedEvent<WorkOrderDtlGridRow>) => {
      if (e.rowType !== "data" || !e.data || !e.column.dataField) return;
      e.cellElement.classList.toggle(
        "cell-state--edited",
        editedCellsRef.current.has(`${e.data.id}:${e.column.dataField}`),
      );
    },
    [],
  );

  // 칸을 눌러 바로 편집이 열리면 행 클릭이 오지 않는다 — 고치는 행을 골라 `삭제` 대상으로 둔다
  const handleEditingStart = (e: { key?: unknown }) => {
    if (e.key == null) return;
    selectRow(String(e.key));
  };

  return (
    <div className="work-order-registration__wrapper panel">
      {/* 리스트 헤더 — 디테일 리스트: 제목 | 전체 N건 + 검색 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      <PanelHeader
        title="작업지시 목록"
        count={dtlQuery.isLoading && rows.length === 0 ? "…" : rows.length}
        onSearch={() => setSearchVisible((prev) => !prev)}
        searchActive={searchVisible}
      />
      {dtlQuery.isError && (
        <p className="work-order-registration__table-error" role="alert">
          작업지시 목록을 불러오지 못했습니다.
        </p>
      )}
      <div className="work-order-registration__table-scroll">
        <DataGrid
          className={`work-order-registration__table ${searchVisible ? "grid--search-visible" : ""}`}
          ref={gridRef}
          height="100%"
          dataSource={rows}
          keyExpr="id"
          onContentReady={onContentReady}
          showBorders
          allowColumnResizing
          columnAutoWidth={false}
          paging={NO_PAGING}
          showRowLines
          showColumnLines
          selectedRowKeys={selectedRowKeys}
          selection={SINGLE_SELECTION}
          onSelectionChanged={handleSelectionChanged}
          onRowClick={handleRowClick}
          onEditingStart={handleEditingStart}
          onRowUpdating={(e) => {
            const key = String(e.key);
            if (sourceRows.some((r) => r.id === key && !r.isNew)) {
              rowChangesRef.current.set(key, {
                ...rowChangesRef.current.get(key),
                ...e.newData,
              });
            }
            setSourceRows((prev) =>
              prev.map((r) =>
                String(r.id) === String(e.key) ? { ...r, ...e.newData } : r,
              ),
            );
          }}
          onCellPrepared={handleCellPrepared}
          onContextMenuPreparing={handleContextMenuPreparing}
          onOptionChanged={(e: { fullName?: string; value?: unknown }) => {
            if (e.fullName !== "editing.changes") return;
            const changes = Array.isArray(e.value)
              ? (e.value as Array<{
                  key?: unknown;
                  type?: string;
                  data?: Record<string, unknown>;
                }>)
              : [];
            const next = changes.length > 0;
            setHasPendingChanges((prev) => (prev === next ? prev : next));
            const nextEditedCells = new Set<string>();
            changes.forEach((change) => {
              if (change.type !== "update" || change.key == null) return;
              Object.keys(change.data ?? {}).forEach((field) => {
                nextEditedCells.add(`${String(change.key)}:${field}`);
              });
            });
            editedCellsRef.current = nextEditedCells;
          }}
        >
          <SearchPanel visible={searchVisible} width={220} placeholder="검색" />
          <LoadPanel enabled={true} showIndicator={true} showPane={true} />
          <Editing
            mode="batch"
            allowAdding={false}
            allowDeleting={false}
            allowUpdating={true}
            // 한 번 눌러 바로 고친다 — 예전에는 행을 골라 두고 다시 두 번 눌러야 열렸다
            // (검수3 #61 "터치 여러번 클릭해서 수정")
            startEditAction="click"
            editRowKey={editRowKey}
            onEditRowKeyChange={setEditRowKey}
          />
          {/* 폭 (시안 [1401] 3820:49346): 담당자 · 주야간 · 수량 120, 단위 80 고정, 나머지
              7 개(작업지시번호 · 지시일자 · 완료예상일자 · 품번 · 품명 · 규격 · 비고)는 남은
              폭을 똑같이 나눈다 (≈180, 시안 182.3). 단위는 시안 이후에 추가된 칸 */}
          <Column
            caption="작업지시번호"
            alignment="center"
            dataField="lotDivNo"
            allowEditing={false}
          />
          <Column
            caption="지시일자"
            alignment="center"
            dataField="prodPlnDt"
            headerCellRender={planDateHeader}
            setCellValue={setPlanDate}
          />
          <Column
            caption="완료예상일자"
            alignment="center"
            dataField="makeEndDt"
            headerCellRender={endDateHeader}
            setCellValue={setEndDate}
          />
          <Column
            caption="품번"
            alignment="center"
            dataField="itmCd"
            allowEditing={false}
          />
          <Column
            caption="품명"
            alignment="left"
            dataField="itmNm"
            allowEditing={false}
            cellRender={renderLeftCell}
          />
          <Column
            caption="규격"
            alignment="center"
            dataField="itmSzNm"
            allowEditing={false}
            cellRender={renderLeftCell}
          />
          <Column
            caption="담당자"
            alignment="center"
            dataField="wrkManNm"
            width={120}
            headerCellRender={workerHeader}
            // 서버가 이름을 비워 보내는 행이 있어 코드로 사용자 이름을 찾아 준다
            calculateDisplayValue={workerDisplay}
            setCellValue={setWorker}
            editCellRender={renderWorkerEditor}
          />
          <Column
            caption="주야간"
            alignment="center"
            dataField="dyNgtNm"
            width={120}
            calculateDisplayValue={shiftDisplay}
            setCellValue={setShift}
            editCellRender={renderShiftEditor}
          />
          <Column
            caption="수량"
            dataField="lotDivQty"
            width={120}
            headerCellRender={quantityHeader}
            {...numberColumn("quantity")}
            setCellValue={setQuantity}
          />
          <Column
            caption="단위"
            alignment="center"
            dataField="uomNm"
            allowEditing={false}
            width={80}
          />
          <Column
            caption="비고"
            alignment="left"
            dataField="mmRmk"
            setCellValue={setRemark}
          />
        </DataGrid>
      </div>

      {popupType === "delete-ask" && (
        <ConfirmPopup
          isOpen
          text="선택한 행을 삭제하시겠습니까?"
          btnCount="double"
          cancelText="취소"
          okText="확인"
          onCancel={() => setPopupType("initial")}
          onConfirm={async () => {
            const ok = await handleDelete();
            if (ok) setPopupType("delete-done");
          }}
        />
      )}

      {popupType === "delete-done" && (
        <ConfirmPopup
          isOpen
          text="삭제되었습니다."
          btnCount="single"
          okText="확인"
          onCancel={() => setPopupType("initial")}
          onConfirm={() => setPopupType("initial")}
        />
      )}

      {popupType === "save-done" && (
        <ConfirmPopup
          isOpen
          text="저장되었습니다."
          btnCount="single"
          okText="확인"
          onCancel={() => setPopupType("initial")}
          onConfirm={() => setPopupType("initial")}
        />
      )}

      {(popupType === "save-error" || popupType === "message") && (
        <ConfirmPopup
          isOpen
          text={popupMessage}
          btnCount="single"
          okText="확인"
          onCancel={() => setPopupType("initial")}
          onConfirm={() => setPopupType("initial")}
        />
      )}
    </div>
  );
};
