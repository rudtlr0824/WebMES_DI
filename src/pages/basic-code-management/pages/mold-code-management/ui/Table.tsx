import "./styles.scss";
import {
  DataGrid,
  Column,
  Editing,
  LoadPanel,
} from "devextreme-react/data-grid";
import { CodeSelectBox, isRowInUse, toCodeOptions } from "@/shared";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Guid from "devextreme/core/guid";
import { useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import type { MoldCode, MoldCodePopupType } from "../model/types";
import {
  mapCoCallToMakeCoLookup,
  normalizeMoldDate,
  useCoCallListQuery,
  useMoldDeleteMutation,
  useMoldListQuery,
  useMoldSaveMutation,
} from "../api";
import { useImmutableCellStyle } from "@/shared/hooks/useImmutableCellStyle";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import { MoldCodePopupInitializer } from "./PopupInitializer";
import { extractApiErrorMessage } from "@/shared/lib";
import { useTabStateWhen } from "@/shared/hooks/useTabState";

type RequiredFieldError = { field: keyof MoldCode; caption: string };

const MOLD_REQUIRED_FIELDS = new Set<keyof MoldCode>([
  "moldNo",
  "moldSeq",
  "moldNm",
]);

const requiredHeader = (caption: string) => (
  <div className="mold-code__required-header">
    <span>{caption}</span>
    <span className="required-badge">*</span>
  </div>
);

function normalizeDiscrdDtCell(value: unknown): string {
  if (value == null || value === "") return "";
  if (value instanceof Date) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, "0");
    const d = String(value.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return normalizeMoldDate(String(value));
}

function newMoldDraftRow(id: string): MoldCode {
  return {
    id,
    isNew: true,
    moldNo: "",
    // Spec (기본값): `MOLD_SEQ` default = 0
    moldSeq: 0,
    moldNm: "",
    makeCoNm: "",
    makeCoCd: "",
    gnteShotQty: null,
    useShotQty: null,
    moldRmk: "",
    gbn: "",
    moldSz: "",
    itmCd: "",
    moldMakeDt: "",
    moldGrdCd: "",
    moldCapaQty: null,
    cycTime: null,
    prsCd: "",
    prsureVal: null,
    discrdDt: "",
    discrdRsn: "",
    deltFlg: "",
    uomWgt: null,
    uomRunWgt: null,
  };
}

function rowMatchesSearch(row: MoldCode, term: string): boolean {
  if (!term) return true;
  const hay = [
    row.moldNo,
    String(row.moldSeq),
    row.moldNm,
    row.makeCoNm,
    String(row.gnteShotQty ?? ""),
    String(row.useShotQty ?? ""),
    row.discrdDt,
    row.discrdRsn,
    row.moldRmk,
  ]
    .join(" ")
    .toLowerCase();
  return hay.includes(term);
}

function validateRequired(row: MoldCode): RequiredFieldError | null {
  if (!row.moldNo?.trim()) return { field: "moldNo", caption: "금형번호" };
  if (typeof row.moldSeq !== "number" || Number.isNaN(row.moldSeq)) {
    return { field: "moldSeq", caption: "차수" };
  }
  if (!row.moldNm?.trim()) return { field: "moldNm", caption: "금형명" };
  return null;
}

export const MoldCodeTable = () => {
  const [popupType, setPopupType] = useState<MoldCodePopupType>("initial");
  const [popupMessage, setPopupMessage] = useState<string>("");
  const [sourceRows, setSourceRows] = useState<MoldCode[]>([]);
  const [editRowKey, setEditRowKey] = useState<string | null>(null);
  // 고른 행은 탭에 기억한다 — 다른 메뉴에 갔다 오면 선택이 풀렸다 (하산 2026-11-10).
  // 저장 전 새 행은 돌아오면 없으므로 남기지 않는다
  const [selectedRowKeys, setSelectedRowKeys] = useTabStateWhen<string[]>(
    "selectedRowKeys",
    [],
    (keys) => !keys.some((key) => sourceRows.find((row) => row.id === key)?.isNew),
  );
  const [hasPendingChanges, setHasPendingChanges] = useState(false);
  const [editedCells, setEditedCells] = useState<Set<string>>(new Set());
  const [showRequiredErrors, setShowRequiredErrors] = useState(false);
  const selectedKeyRef = useRef<string | null>(null);
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const { onCellPrepared: onImmutableCellPrepared } = useImmutableCellStyle(
    gridRef,
    selectedRowKeys,
    // Spec (기본코드): `MOLD_NO` 수정여부=N; `MOLD_SEQ` 수정여부=Y
    { immutableDataFields: ["moldNo"] },
  );

  const listQuery = useMoldListQuery();
  const saveMutation = useMoldSaveMutation();
  const deleteMutation = useMoldDeleteMutation();
  const coCallQuery = useCoCallListQuery();

  const hasNewRows = sourceRows.some((r) => r.isNew);
  useUnsavedChangesRegistration(hasPendingChanges || hasNewRows);

  // 다시 받은 목록 뒤에 아직 저장하지 않은 새 행을 그대로 둔다 — 새 행 여러 개 중 일부만
  // 저장되거나(나머지는 서버가 거절) 한 행을 저장해 재조회할 때 다른 새 행이 사라지지 않게
  useEffect(() => {
    const data = listQuery.data;
    if (data) {
      setSourceRows((prev) => [...data, ...prev.filter((row) => row.isNew)]);
    }
  }, [listQuery.data]);

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (listQuery.isFetching) {
      grid.beginCustomLoading("로딩 중...");
    } else {
      grid.endCustomLoading();
    }
    return () => {
      grid.endCustomLoading();
    };
  }, [listQuery.isFetching, gridRef]);

  useEffect(() => {
    selectedKeyRef.current = selectedRowKeys[0] ?? null;
  }, [selectedRowKeys]);

  useEffect(() => {
    gridRef.current?.instance().repaint();
  }, [editedCells, showRequiredErrors, gridRef]);

  const filterValues = useFilter((s) => s.values);
  const searchTerm = useMemo(
    () =>
      String(filterValues.search ?? "")
        .trim()
        .toLowerCase(),
    [filterValues.search],
  );

  const rows = useMemo(
    () => sourceRows.filter((r) => rowMatchesSearch(r, searchTerm)),
    [sourceRows, searchTerm],
  );
  const { focusRow, onContentReady: handleFocusContentReady } =
    useGridRowFocus(gridRef);

  const makeCoLookup = useMemo(() => {
    const map = new Map<string, string>();
    mapCoCallToMakeCoLookup(coCallQuery.data).forEach(({ code, name }) => {
      map.set(code, name);
    });
    const ingest = (r: MoldCode) => {
      const code = String(r.makeCoCd ?? "").trim();
      const name = String(r.makeCoNm ?? "").trim();
      if (code && !map.has(code)) {
        map.set(code, name || code);
      }
    };
    listQuery.data?.forEach(ingest);
    sourceRows.forEach(ingest);
    return Array.from(map.entries())
      .sort(([, a], [, b]) => a.localeCompare(b))
      .map(([code, name]) => ({ name, code }));
  }, [coCallQuery.data, listQuery.data, sourceRows]);

  const makeCoNameByCode = useMemo(
    () => new Map(makeCoLookup.map((item) => [item.code, item.name])),
    [makeCoLookup],
  );

  // A안: 제작업체 콤보 — 코드+코드명 2컬럼 드롭다운 옵션 (셀은 코드 저장 valueExpr=code)
  const makeCoOptions = useMemo(
    () => toCodeOptions(makeCoLookup, { code: "code", name: "name" }),
    [makeCoLookup],
  );

  /** Bir xil `makeCoCd` uchun boshqa qatordan kelgan `makeCoNm` (GET da null bo‘lsa ham). */
  const makeCoPeerNmByCode = useMemo(() => {
    const m = new Map<string, string>();
    const ingest = (r: MoldCode) => {
      const cd = String(r.makeCoCd ?? "").trim();
      const nm = String(r.makeCoNm ?? "").trim();
      if (cd && nm) m.set(cd, nm);
    };
    listQuery.data?.forEach(ingest);
    sourceRows.forEach(ingest);
    return m;
  }, [listQuery.data, sourceRows]);

  /**
   * 제작업체 콤보는 코드(makeCoCd)를 넣는다 — 표시용 이름과 폐기일자 형식을 맞춘다.
   * 그리드 행에 반영하는 onRowUpdating 과, 표의 수정을 합쳐 저장할 행을 만드는 `저장` 이
   * 함께 쓴다
   */
  const fillDerivedFields = useCallback(
    (data: Partial<MoldCode>) => {
      if (data.makeCoCd !== undefined) {
        const code = String(data.makeCoCd ?? "").trim();
        data.makeCoNm = makeCoNameByCode.get(code) ?? null;
      }
      if (data.discrdDt !== undefined) {
        data.discrdDt = normalizeDiscrdDtCell(data.discrdDt);
      }
      return data;
    },
    [makeCoNameByCode],
  );

  /**
   * `저장` 이 고르는 행(비어 있는 필수 칸 · 서버가 거절한 행). 이 선택에서는 다른 행의
   * 미저장 수정을 지우지 않는다 — 저장된 행을 고치던 중에 새 행의 빈 칸으로 옮겨지면
   * 그 수정이 사라진다
   */
  const selectFromSaveRef = useRef<string | null>(null);
  const forceSelect = useCallback(
    (key: string) => {
      setSelectedRowKeys([key]);
      gridRef.current?.instance().selectRows([key], false);
    },
    [gridRef],
  );
  const selectKeepingChanges = useCallback(
    (key: string) => {
      selectFromSaveRef.current = key;
      forceSelect(key);
    },
    [forceSelect],
  );

  /** 저장 전 새 행인지 — 핸들러가 렌더 사이에도 최신 목록을 보게 ref 로 둔다 */
  const sourceRowsRef = useRef(sourceRows);
  useEffect(() => {
    sourceRowsRef.current = sourceRows;
  }, [sourceRows]);
  const isNewKey = useCallback(
    (key: string | null) =>
      key != null && sourceRowsRef.current.some((row) => row.id === key && row.isNew),
    [],
  );

  /**
   * 한 행의 미저장 수정만 지운다. 예전에는 행을 옮기거나 `추가` 할 때 cancelEditData() 로
   * 표의 모든 수정을 지워, 새 행에 친 값이 사라졌다 (검수5 2026-11-20 3번)
   */
  const dropRowChanges = useCallback(
    (key: string | null) => {
      const grid = gridRef.current?.instance();
      if (!grid || key == null) return;
      const changes = (grid.option("editing.changes") ?? []) as Array<{
        key?: unknown;
      }>;
      if (!changes.some((change) => String(change.key) === key)) return;
      grid.option(
        "editing.changes",
        changes.filter((change) => String(change.key) !== key),
      );
      setEditRowKey(null);
    },
    [gridRef],
  );

  const handleAdd = () => {
    void coCallQuery.refetch();
    // 새 행은 몇 개든 넣는다. 저장된 행을 고치던 중이면 그 수정만 버리고(행을 옮길 때와
    // 같다), 새 행에 친 값은 남긴다 — 예전에는 새 행을 하나만 두고 `추가` 때 표의 모든
    // 수정을 지웠다 (검수5 2026-11-20 3번)
    const leaving = selectedKeyRef.current;
    if (!isNewKey(leaving)) dropRowChanges(leaving);
    setShowRequiredErrors(false);

    const key = new Guid().toString();
    setSourceRows((prev) => [...prev, newMoldDraftRow(key)]);
    setEditRowKey(key);
    setSelectedRowKeys([key]);
    selectedKeyRef.current = key;
    // 목록 맨 아래에 붙으므로 그 행까지 내려가 첫 입력 칸을 연다
    focusRow(key, { edit: true });
  };

  const handleRowClick = (e: { rowType?: string; key?: unknown }) => {
    if (e.rowType !== "data" || e.key == null) return;
    const key = String(e.key);
    const prevSelectedKey = selectedKeyRef.current;
    if (prevSelectedKey === key) {
      return;
    }

    setSelectedRowKeys([key]);
    gridRef.current?.instance().selectRows([key], false);

    if (isNewKey(key)) {
      setEditRowKey(key);
    }
  };

  const handleSelectionChanged = useCallback(
    (e: { selectedRowKeys: unknown[] }) => {
      const keys = (e.selectedRowKeys ?? []) as string[];
      const nextKey = keys[0] != null ? String(keys[0]) : null;
      const prevKey = selectedKeyRef.current;
      const fromSave = nextKey !== null && nextKey === selectFromSaveRef.current;
      selectFromSaveRef.current = null;

      // 저장된 행의 수정은 다른 행으로 옮기면 버린다(예전과 같음). 새 행에 친 값은
      // 남겨 두고 `저장` 때 모든 새 행을 함께 보낸다
      if (
        !fromSave &&
        prevKey !== null &&
        nextKey !== null &&
        prevKey !== nextKey &&
        !isNewKey(prevKey)
      ) {
        dropRowChanges(prevKey);
      }

      setSelectedRowKeys(keys);
    },
    [dropRowChanges, isNewKey, setSelectedRowKeys],
  );

  const selectedKey = selectedRowKeys[0] ?? null;

  // 새 행이 있으면 아무 행도 고르지 않아도 저장할 수 있다
  const isSaveDisabled =
    (selectedKey == null && !hasNewRows) || saveMutation.isPending;
  const isDeleteDisabled = selectedKey == null || deleteMutation.isPending;

  /**
   * `저장` — 모든 새 행(각각 POST)과 고친 저장된 행(PUT)을 보낸다. 예전에는 고른 행 하나만
   * 보내고 새 행도 하나만 둘 수 있었다 (검수5 2026-11-20 3번)
   */
  const handleSaveEditData = async () => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    // 열려 있는 칸의 값부터 표의 수정 목록에 넣는다
    grid.closeEditCell();

    // 표에 쌓인 수정. 보내기 전에는 표에 그대로 두고, 들어간 행의 것만 하나씩 지운다 —
    // 중간에 서버가 거절해도 남은 행의 값이 표에 남아 다음 저장 때 다시 보낸다
    const changes = (
      (grid.option("editing.changes") ?? []) as Array<{
        key?: unknown;
        type?: string;
        data?: Partial<MoldCode>;
      }>
    ).filter((change) => change.type === "update" && change.key != null);
    const changeByKey = new Map(
      changes.map((change) => [String(change.key), change.data ?? {}]),
    );
    const withChanges = (row: MoldCode): MoldCode => ({
      ...row,
      ...fillDerivedFields({ ...(changeByKey.get(row.id) ?? {}) }),
    });
    const newRows = sourceRows.filter((r) => r.isNew).map(withChanges);
    // 저장된 행의 수정은 다른 행으로 옮기면 버려지므로 보통 고른 행 하나다
    const editedRows = sourceRows
      .filter((r) => !r.isNew && changeByKey.has(r.id))
      .map(withChanges);
    if (newRows.length === 0 && editedRows.length === 0) return;

    // 비어 있는 필수 칸이 있으면 아무것도 보내지 않는다 — 친 값은 표에 그대로 둔다
    for (const row of [...newRows, ...editedRows]) {
      const requiredError = validateRequired(row);
      if (!requiredError) continue;
      setShowRequiredErrors(true);
      setPopupMessage(`[${requiredError.caption}]을 입력해주세요.`);
      setPopupType("save-required");
      selectKeepingChanges(row.id);
      setEditRowKey(row.id);
      // 팝업을 닫으면 비어 있던 칸에 커서가 간다
      focusRow(row.id, { edit: requiredError.field });
      return;
    }

    const selectedBefore = selectedKey != null ? String(selectedKey) : null;
    /** 고른 행이 새 행이었으면 저장 뒤 서버 키(금형번호::차수)로 다시 고른다 */
    let selectedAfter = selectedBefore;
    /** 지금 보내고 있는 행 — 서버가 거절하면 어느 행인지 알려 준다 */
    let sending: MoldCode | null = null;
    try {
      for (const row of [...newRows, ...editedRows]) {
        sending = row;
        await saveMutation.mutateAsync(row);
        // 들어간 행의 수정은 표에서 지우고, 새 행은 그 자리에서 저장된 행(키 = 금형번호::차수)
        // 으로 바꾼다 — 재조회가 같은 키의 서버 행으로 갈아 끼우고, 뒤의 행이 거절돼도 다음
        // 저장 때 다시 보내지 않는다. 재조회 전에도 행이 보여 선택 · 스크롤이 유지된다
        dropRowChanges(row.id);
        const prevId = row.id;
        const saved: MoldCode = row.isNew
          ? { ...row, id: `${row.moldNo.trim()}::${row.moldSeq}`, isNew: false }
          : row;
        setSourceRows((prev) => prev.map((r) => (r.id === prevId ? saved : r)));
        if (prevId === selectedBefore) selectedAfter = saved.id;
      }
    } catch (error) {
      // 앞의 행은 저장됐고, 거절된 행과 그 뒤의 새 행은 화면에 남는다
      const failed = sending as MoldCode | null;
      const reason = extractApiErrorMessage(error, "저장에 실패했습니다.");
      const code = String(failed?.moldNo ?? "").trim();
      setPopupMessage(code ? `${reason} [${code}]` : reason);
      setPopupType("message");
      if (failed) selectKeepingChanges(failed.id);
      return;
    }

    if (selectedAfter && selectedAfter === selectedBefore) {
      selectKeepingChanges(selectedAfter);
    } else {
      setSelectedRowKeys(selectedAfter ? [selectedAfter] : []);
    }
    if (selectedAfter) focusRow(selectedAfter);
    setEditRowKey(null);
    setShowRequiredErrors(false);
    setPopupType("save-done");
  };

  const handleDelete = async () => {
    if (selectedRowKeys.length === 0) {
      setPopupMessage("삭제할 행을 선택해주세요.");
      setPopupType("message");
      throw new Error("mold-delete-no-selection");
    }
    const key = String(selectedRowKeys[0]);
    const grid = gridRef.current?.instance();
    const visible = grid?.getVisibleRows() ?? [];
    const row =
      (visible.find((r) => String(r.key) === key)?.data as
        MoldCode | undefined) ??
      sourceRows.find((r) => r.id === key) ??
      rows.find((r) => r.id === key);
    if (!row) {
      setPopupMessage("선택한 행을 찾을 수 없습니다.");
      setPopupType("message");
      throw new Error("mold-delete-no-row");
    }

    try {
      if (row.isNew) {
        // 표에 쌓인 그 행의 수정도 함께 지운다 — 없는 행의 수정이 남으면 저장 때 걸린다
        dropRowChanges(key);
        setSourceRows((prev) => prev.filter((item) => item.id !== key));
      } else {
        await deleteMutation.mutateAsync(row);
        setSourceRows((prev) => prev.filter((item) => item.id !== key));
      }
      setSelectedRowKeys([]);
      setEditRowKey(null);
    } catch (e) {
      setPopupMessage(extractApiErrorMessage(e, "삭제에 실패했습니다."));
      setPopupType("message");
      throw e;
    }
  };

  const handleDeleteClick = () => {
    if (selectedRowKeys.length === 0) return;
    setPopupType("delete-ask");
  };

  // VER.3: 추가/삭제/저장 버튼을 공통 리본으로 이전 (핸들러는 이 화면에 유지)
  useRegisterRibbon([
    { key: "add", onClick: handleAdd },
    { key: "delete", onClick: handleDeleteClick, disabled: isDeleteDisabled },
    { key: "print", onClick: () => window.print() },
    {
      key: "save",
      onClick: () => void handleSaveEditData(),
      disabled: isSaveDisabled,
    },
  ]);

  return (
    <div className="mold-code__table-wrapper panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      <PanelHeader
        title="금형코드 목록"
        count={
          listQuery.isLoading && sourceRows.length === 0
            ? "…"
            : sourceRows.length
        }
      />
      {listQuery.isError && (
        <p className="mold-code__table-error" role="alert">
          목록을 불러오지 못했습니다.
        </p>
      )}
      <div className="mold-code__table-scroll">
        <DataGrid
          className="mold-code__table"
          height="100%"
          ref={gridRef}
          dataSource={rows}
          showBorders
          allowColumnResizing
          columnAutoWidth={false}
          keyExpr="id"
          onContentReady={handleFocusContentReady}
          paging={{ enabled: false }}
          showRowLines
          showColumnLines
          selectedRowKeys={selectedRowKeys}
          selection={{ mode: "single" }}
          onSelectionChanged={handleSelectionChanged}
          onRowClick={handleRowClick}
          onCellClick={(e) => {
            if (e.rowType !== "data" || e.key == null) return;
            const key = String(e.key);
            // 새 행은 한 번 눌러 바로 고친다 (저장된 행은 두 번 눌러야 한다)
            if (isNewKey(key)) {
              if (selectedKeyRef.current !== key) {
                forceSelect(key);
              }
              setEditRowKey(key);
              const grid = gridRef.current?.instance();
              if (
                typeof e.rowIndex === "number" &&
                typeof e.columnIndex === "number"
              ) {
                grid?.editCell(e.rowIndex, e.columnIndex);
              }
            }
          }}
          onCellDblClick={(e) => {
            if (e.rowType !== "data" || e.key == null) return;
            const key = String(e.key);
            // Only start editing if the row is already selected.
            if (selectedKeyRef.current !== key) return;
            setEditRowKey(key);
          }}
          onRowPrepared={(e) => {
            if (e.rowType !== "data") return;
            const data = e.data as MoldCode | undefined;
            e.rowElement.classList.toggle(
              "mold-code__row--new",
              Boolean(data?.isNew),
            );
            e.rowElement.classList.toggle(
              "row-disabled",
              !isRowInUse(data?.deltFlg),
            );
          }}
          onCellPrepared={(e) => {
            onImmutableCellPrepared(e);
            if (e.rowType !== "data" || !e.data || !e.column.dataField) {
              return;
            }
            const row = e.data as MoldCode;
            const field = e.column.dataField as keyof MoldCode;
            const value = row[field];
            e.cellElement.classList.toggle(
              "cell-state--edited",
              editedCells.has(`${row.id}:${String(field)}`),
            );
            e.cellElement.classList.toggle(
              "cell-state--required-error",
              showRequiredErrors &&
                MOLD_REQUIRED_FIELDS.has(field) &&
                String(value ?? "").trim() === "",
            );
          }}
          onEditingStart={(e) => {
            const data = e.data as MoldCode | undefined;
            if (!data || data.isNew) return;
            const field = e.column?.dataField as string | undefined;
            // Spec: `MOLD_NO` 수정여부=N (immutable after save)
            if (field === "moldNo") {
              e.cancel = true;
            }
          }}
          onRowUpdating={(e) => {
            // 그리드가 수정을 행에 반영할 때도 이름 · 날짜 형식을 e.newData 에 직접 맞춘다
            const newData = e.newData as Partial<MoldCode>;
            fillDerivedFields(newData);
            setSourceRows((prev) =>
              prev.map((item) =>
                item.id === e.key ? { ...item, ...newData } : item,
              ),
            );
          }}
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
            setEditedCells(nextEditedCells);
          }}
        >
          <LoadPanel enabled={true} showIndicator={true} showPane={true} />
          <Editing
            mode="batch"
            allowAdding={false}
            allowDeleting={false}
            allowUpdating={true}
            confirmDelete={false}
            useIcons={true}
            newRowPosition="last"
            startEditAction="dblClick"
            editRowKey={editRowKey}
            onEditRowKeyChange={setEditRowKey}
          />
          {/* 칸 너비는 구버전 시안 [1110] 4555:44074 — 8 칸 158.5, 비고가 나머지 */}
          <Column
            dataField="moldNo"
            caption="금형번호"
            alignment="center"
            width={158.5}
            headerCellRender={() => requiredHeader("금형번호")}
            fixed
            fixedPosition="left"
          />
          <Column
            dataField="moldSeq"
            caption="차수"
            alignment="center"
            dataType="number"
            width={158.5}
            headerCellRender={() => requiredHeader("차수")}
          />
          <Column
            dataField="moldNm"
            caption="금형명"
            alignment="left"
            width={158.5}
            headerCellRender={() => requiredHeader("금형명")}
          />
          <Column
            dataField="makeCoCd"
            caption="제작업체"
            alignment="center"
            width={158.5}
            calculateDisplayValue={(row: MoldCode) => {
              const nm = String(row.makeCoNm ?? "").trim();
              if (nm) return nm;
              const code = String(row.makeCoCd ?? "").trim();
              if (!code) return "";
              const peer = makeCoPeerNmByCode.get(code);
              if (peer) return peer;
              const sys = makeCoNameByCode.get(code);
              if (sys && sys !== code) return sys;
              return "";
            }}
            // A안 편집: 코드/코드명 헤더 드롭다운 (셀에는 코드 저장)
            editCellRender={(cell) => (
              <CodeSelectBox
                data={makeCoOptions}
                value={String(cell.value ?? "")}
                onChange={(v) => {
                  cell.setValue(v);
                  // 값을 고르면 편집을 닫는다 — 닫지 않으면 셀 편집기가
                  // 다시 그려지면서 autoOpen 이 목록을 또 펼친다.
                  cell.component.closeEditCell();
                }}
                autoOpen
                loading={coCallQuery.isLoading}
              />
            )}
            cellRender={({ text }) => (
              <div className="custom-table-cell left">{text}</div>
            )}
          />
          {/* 타수는 수량 공통 규칙 — 쉼표, 칸 안 오른쪽 (2026-10-14) */}
          <Column
            dataField="gnteShotQty"
            caption="보증타수"
            width={158.5}
            {...numberColumn("quantity")}
          />
          <Column
            dataField="useShotQty"
            caption="사용타수"
            width={158.5}
            {...numberColumn("quantity")}
          />
          <Column
            dataField="discrdDt"
            caption="폐기일자"
            alignment="center"
            dataType="date"
            format="yyyy-MM-dd"
            editorOptions={{ displayFormat: "yyyy-MM-dd" }}
            width={158.5}
            setCellValue={(rowData: MoldCode, value: unknown) => {
              rowData.discrdDt = normalizeDiscrdDtCell(value);
            }}
          />
          <Column
            dataField="discrdRsn"
            caption="폐기사유"
            alignment="left"
            width={158.5}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="moldRmk"
            caption="비고"
            alignment="center"
            // 남은 폭을 쓰되 150 아래로는 줄지 않는다 — 폭이 없으면 다른 칸의 합(158.5 × 8 =
            // 1268)이 목록보다 넓어지는 순간(화면 확대 · 메뉴 고정) 0 이 되어 칸이 통째로
            // 사라졌다 (검수5 2026-11-20 3번, 설비코드관리 #707 과 같은 처리)
            minWidth={150}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
        </DataGrid>
      </div>
      <MoldCodePopupInitializer
        type={popupType}
        changeType={setPopupType}
        onDelete={handleDelete}
        message={popupMessage}
      />
    </div>
  );
};
