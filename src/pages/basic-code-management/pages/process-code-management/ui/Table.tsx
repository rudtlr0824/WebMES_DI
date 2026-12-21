import "./styles.scss";
import {
  DataGrid,
  Column,
  Editing,
  LoadPanel,
} from "devextreme-react/data-grid";
import { CodeSelectBox, toCodeOptions } from "@/shared";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Guid from "devextreme/core/guid";
import { isAxiosError } from "axios";
import { PopupInitializer } from "./PopupInitializer";
import type { PopupType, ProcessCode } from "../model/types";
import {
  useRoutDeleteMutation,
  useRoutListQuery,
  useRoutSaveMutation,
} from "../api";
import { useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader } from "@/shared";
import { useSysCodeByClass } from "@/entities/sys-code";
import { useImmutableCellStyle } from "@/shared/hooks/useImmutableCellStyle";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import { extractApiErrorMessage } from "@/shared/lib";
import { useTabStateWhen } from "@/shared/hooks/useTabState";

const WORKPLACE_CLASS_CODE = "L-999";
type CodeOption = { code: string; name: string };

function rowMatchesSearch(
  row: ProcessCode,
  term: string,
  locNameByCode: Map<string, string>,
): boolean {
  if (!term) return true;
  const locName = locNameByCode.get(String(row.locCd ?? "").trim()) ?? "";
  const hay = [
    String(row.routOrdSeq),
    row.routCd,
    row.routNm,
    row.locCd,
    locName,
    row.routRmk,
  ]
    .join(" ")
    .toLowerCase();
  return hay.includes(term);
}

function toCodeOption(item: unknown): CodeOption | null {
  if (!item || typeof item !== "object") return null;
  const rec = item as Record<string, unknown>;
  const code = String(rec.clssCd ?? rec.code ?? rec.value ?? "").trim();
  const name = String(rec.clssDesc ?? rec.label ?? rec.name ?? code).trim();
  if (!code) return null;
  return { code, name: name || code };
}

type ProcessCodeTableProps = {
  /** 조회 클릭 카운터 — 증가 시 미저장 행 초기화 + 재조회 */
  searchTick?: number;
};

export const ProcessCodeTable = ({ searchTick = 0 }: ProcessCodeTableProps) => {
  const [popupType, setPopupType] = useState<PopupType>("initial");
  const [popupMsg, setPopupMsg] = useState("");
  const [sourceRows, setSourceRows] = useState<ProcessCode[]>([]);
  const [editRowKey, setEditRowKey] = useState<string | null>(null);
  // 고른 행은 탭에 기억한다 — 다른 메뉴에 갔다 오면 선택이 풀렸다 (하산 2026-11-10).
  // 저장 전 새 행은 돌아오면 없으므로 남기지 않는다
  const [selectedRowKeys, setSelectedRowKeys] = useTabStateWhen<string[]>(
    "selectedRowKeys",
    [],
    (keys) => !keys.some((key) => sourceRows.find((row) => row.id === key)?.isNew),
  );
  // D-4: 저장 시도에서 필수값이 빈 셀을 빨갛게 표시
  const [showRequiredErrors, setShowRequiredErrors] = useState(false);
  // D-3: batch 편집의 미커밋 변경 (editing.changes 옵션 반영)
  const [pendingChanges, setPendingChanges] = useState<unknown[]>([]);
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  const listQuery = useRoutListQuery();
  const saveMutation = useRoutSaveMutation();
  const deleteMutation = useRoutDeleteMutation();
  const workplaceCodeQuery = useSysCodeByClass(WORKPLACE_CLASS_CODE);
  const selectedKeyRef = useRef<string | null>(null);
  const { onCellPrepared: onImmutableCellPrepared } = useImmutableCellStyle(
    gridRef,
    selectedRowKeys,
    { immutableDataFields: ["routCd"] },
  );

  // 다시 받은 목록 뒤에 아직 저장하지 않은 새 행을 그대로 둔다 — 새 행 여러 개 중 일부만
  // 저장되거나(나머지는 서버가 거절) 한 행을 저장해 재조회할 때 다른 새 행이 사라졌다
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

  // 조회 클릭 → 미저장(추가) 행 폐기, 편집/선택 해제 후 서버 데이터로 초기화 + 재조회
  useEffect(() => {
    if (searchTick === 0) return;
    const grid = gridRef.current?.instance();
    grid?.cancelEditData();
    setEditRowKey(null);
    setSelectedRowKeys([]);
    setSourceRows(listQuery.data ?? []);
    void listQuery.refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTick]);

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
   * 한 행의 미저장 수정만 지운다. 예전에는 행을 옮길 때 cancelEditData() 로 표의 모든
   * 수정을 지워, 새 행에 친 값이 다른 행을 누르는 순간 사라졌다 (검수5 2026-11-20 1번)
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

  /**
   * `저장` 이 고르는 행(비어 있는 필수 칸 · 서버가 거절한 행). 이 선택에서는 다른 행의
   * 미저장 수정을 지우지 않는다 — 저장된 행을 고치던 중에 새 행의 빈 칸으로 옮겨지면
   * 그 수정이 사라졌다
   */
  const selectFromSaveRef = useRef<string | null>(null);
  const selectFromSave = (key: string) => {
    selectFromSaveRef.current = key;
    setSelectedRowKeys([key]);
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

  const workplaceLookup = useMemo<CodeOption[]>(() => {
    if (workplaceCodeQuery.data && workplaceCodeQuery.data.length > 0) {
      const options = workplaceCodeQuery.data
        .map((item) => toCodeOption(item))
        .filter((v): v is CodeOption => v !== null);
      if (options.length > 0) return options;
    }
    const map = new Map<string, string>();
    sourceRows.forEach((row) => {
      const code = String(row.locCd ?? "").trim();
      if (!code) return;
      map.set(code, code);
    });
    return Array.from(map.entries()).map(([code, name]) => ({ code, name }));
  }, [workplaceCodeQuery.data, sourceRows]);

  const locNameByCode = useMemo(
    () => new Map(workplaceLookup.map((item) => [item.code, item.name])),
    [workplaceLookup],
  );

  // A안: 작업장 콤보 — 코드+코드명 2컬럼 드롭다운 옵션 (셀은 코드 저장 valueExpr=code)
  const workplaceOptions = useMemo(
    () => toCodeOptions(workplaceLookup, { code: "code", name: "name" }),
    [workplaceLookup],
  );

  const filterValues = useFilter((s) => s.values);
  const searchTerm = useMemo(
    () =>
      String(filterValues.search ?? "")
        .trim()
        .toLowerCase(),
    [filterValues.search],
  );

  const rows = useMemo(
    () =>
      sourceRows.filter((r) => rowMatchesSearch(r, searchTerm, locNameByCode)),
    [sourceRows, searchTerm, locNameByCode],
  );
  const { focusRow, onContentReady: handleFocusContentReady } =
    useGridRowFocus(gridRef);

  const handleAdd = () => {
    void workplaceCodeQuery.refetch();
    const key = new Guid().toString();
    // 순번 중복("이미 존재하는 공정순번입니다") 방지 — 기존 최대값 + 1
    const nextSeq =
      sourceRows.reduce((max, r) => Math.max(max, r.routOrdSeq ?? 0), 0) + 1;
    const newRow: ProcessCode = {
      id: key,
      isNew: true,
      routOrdSeq: nextSeq,
      routCd: "",
      routNm: "",
      locCd: "",
      routRmk: "",
    };
    setSourceRows((prev) => [...prev, newRow]);
    setEditRowKey(key);
    setSelectedRowKeys([key]);
    // 목록 맨 아래에 붙으므로 그 행까지 내려가 첫 입력 칸(공정코드)을 연다
    focusRow(key, { edit: true });
  };

  const hasNewRows = sourceRows.some((r) => r.isNew);
  // 새 행이 있으면 아무 행도 고르지 않아도 저장할 수 있다
  const isSaveDisabled = selectedRowKeys.length === 0 && !hasNewRows;
  const isDeleteDisabled = selectedRowKeys.length === 0;

  // native alert 대신 Figma 스타일 ConfirmPopup 으로 오류 표시
  const showError = (msg: string) => {
    setPopupMsg(msg);
    setPopupType("error");
  };

  /** 비어 있는 첫 필수 칸 — 저장 전에 막는다 */
  const findMissing = (
    row: ProcessCode,
  ): { field: "routCd" | "routNm" | "locCd" | null; message: string } | null => {
    if (!row.routCd?.trim()) return { field: "routCd", message: "공정코드를 입력해주세요." };
    if (!row.routNm?.trim()) return { field: "routNm", message: "공정명을 입력해주세요." };
    if (!row.locCd?.trim()) return { field: "locCd", message: "작업장을 선택해주세요." };
    if (typeof row.routOrdSeq !== "number" || Number.isNaN(row.routOrdSeq)) {
      return { field: null, message: "순서를 입력해주세요." };
    }
    return null;
  };

  /**
   * `저장` — 모든 새 행(각각 POST)과 고친 저장된 행(PUT)을 보낸다. 예전에는 고른 행 하나만
   * 보내, 새 행을 여러 개 넣어도 하나만 저장됐다 (검수5 2026-11-20 1번)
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
        data?: Partial<ProcessCode>;
      }>
    ).filter((change) => change.type === "update" && change.key != null);
    const changeByKey = new Map(
      changes.map((change) => [String(change.key), change.data ?? {}]),
    );
    const withChanges = (row: ProcessCode): ProcessCode => ({
      ...row,
      ...(changeByKey.get(row.id) ?? {}),
    });
    const newRows = sourceRows.filter((r) => r.isNew).map(withChanges);
    // 저장된 행의 수정은 다른 행으로 옮기면 버려지므로 보통 고른 행 하나다
    const editedRows = sourceRows
      .filter((r) => !r.isNew && changeByKey.has(r.id))
      .map(withChanges);
    if (newRows.length === 0 && editedRows.length === 0) return;

    // 비어 있는 필수 칸이 있으면 아무것도 보내지 않는다 — 친 값은 표에 그대로 둔다
    for (const row of [...newRows, ...editedRows]) {
      const missing = findMissing(row);
      if (!missing) continue;
      setShowRequiredErrors(true);
      grid.repaint();
      showError(missing.message);
      selectFromSave(row.id);
      if (missing.field) focusRow(row.id, { edit: missing.field });
      return;
    }
    setShowRequiredErrors(false);

    const selectedBefore = selectedRowKeys[0] ?? null;
    /** 고른 행이 새 행이었으면 저장 뒤 서버 키(공정코드)로 다시 고른다 */
    let selectedAfter = selectedBefore;
    /** 지금 보내고 있는 행 — 서버가 거절하면 어느 행인지 알려 준다 */
    let sending: ProcessCode | null = null;
    try {
      for (const row of [...newRows, ...editedRows]) {
        sending = row;
        const res = await saveMutation.mutateAsync(row);
        // 백엔드는 HTTP 200 + result<0 으로 실패를 알림 (예: 순번 중복)
        if (res && typeof res.result === "number" && res.result < 1) {
          throw new Error(res.message || "저장에 실패했습니다.");
        }
        // 들어간 행의 수정은 표에서 지운다. 저장된 행은 보낸 값으로 먼저 바꿔 두어,
        // 재조회가 오기 전에 옛 값이 잠깐 보이지 않게 한다
        dropRowChanges(row.id);
        // 들어간 새 행은 그 자리에서 저장된 행(키 = 공정코드)으로 바꾼다 — 재조회가 같은
        // 키의 서버 행으로 갈아 끼우고, 뒤의 행이 거절돼도 다음 저장 때 다시 보내지 않는다.
        // 재조회 전에도 행이 보여 선택 · 스크롤이 유지된다
        const prevId = row.id;
        const saved: ProcessCode = row.isNew
          ? { ...row, id: row.routCd.trim(), isNew: false }
          : row;
        setSourceRows((prev) => prev.map((r) => (r.id === prevId ? saved : r)));
        if (prevId === selectedBefore) selectedAfter = saved.id;
      }
    } catch (error) {
      // 앞의 행은 저장됐고, 거절된 행과 그 뒤의 새 행은 화면에 남는다
      const failed = sending as ProcessCode | null;
      const reason =
        error instanceof Error && !isAxiosError(error)
          ? error.message
          : extractApiErrorMessage(error, "저장에 실패했습니다.");
      const code = String(failed?.routCd ?? "").trim();
      showError(code ? `${reason} [${code}]` : reason);
      if (failed) selectFromSave(failed.id);
      return;
    }

    setSelectedRowKeys(selectedAfter ? [selectedAfter] : []);
    if (selectedAfter) focusRow(selectedAfter);
    setEditRowKey(null);
    setPopupType("save-done");
  };

  const handleDelete = async () => {
    if (selectedRowKeys.length === 0) return;
    const key = selectedRowKeys[0];
    const row =
      rows.find((r) => r.id === key) ?? sourceRows.find((r) => r.id === key);
    if (!row) return;

    try {
      if (row.isNew) {
        // 표에 쌓인 그 행의 수정도 함께 지운다 — 없는 행의 수정이 남으면 저장 때 걸린다
        dropRowChanges(key);
        setSourceRows((prev) => prev.filter((item) => item.id !== key));
      } else if (row.routCd?.trim()) {
        await deleteMutation.mutateAsync(row.routCd.trim());
      }
      setSelectedRowKeys([]);
      setEditRowKey(null);
      setPopupType("delete-done");
    } catch (error) {
      showError(extractApiErrorMessage(error, "삭제에 실패했습니다."));
    }
  };

  const handleDeleteClick = () => {
    if (selectedRowKeys.length === 0) return;
    setPopupType("delete-ask");
  };

  // D-3: 신규 행이 있거나 batch 편집에 미커밋 변경이 있으면 dirty
  const isDirty = useMemo(
    () => pendingChanges.length > 0 || sourceRows.some((r) => r.isNew),
    [pendingChanges, sourceRows],
  );
  useUnsavedChangesRegistration(isDirty);

  // VER.3: 추가/삭제/저장 버튼을 공통 리본으로 이전 (핸들러는 이 화면에 유지).
  // 저장은 항상 맨 오른쪽 (유진선 2026-08-08)
  useRegisterRibbon([
    { key: "add", onClick: handleAdd },
    {
      key: "delete",
      onClick: handleDeleteClick,
      disabled: isDeleteDisabled || deleteMutation.isPending,
    },
    // 인쇄 — 리본 인쇄는 화면 전체 ([1101]·[1102] 와 같은 자리, 2026-10-14)
    { key: "print", onClick: () => window.print() },
    {
      key: "save",
      // D-3: 변경된 내용이 있을 때만 저장 활성화
      onClick: () => void handleSaveEditData(),
      disabled: isSaveDisabled || saveMutation.isPending || !isDirty,
    },
  ]);

  return (
    <div className="process-code__table-wrapper panel">
      {/* 클래스 이름은 이 화면 것(process-code__*) — 예전에는 [1102] 품목군 등록과 같은
          product-group__* 를 써서 이 화면 스타일(표 테두리 등)이 그 화면에도 걸렸다 (2026-10-14) */}
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      <PanelHeader
        // VER.3 목록 머리글 — 화면 이름 + 목록 ([1100] 품목 목록 · [1102] 품목군 목록, 2026-10-14)
        title="공정코드 목록"
        count={listQuery.isLoading && rows.length === 0 ? "…" : rows.length}
      />
      {listQuery.isError && (
        <p className="process-code__table-error" role="alert">
          목록을 불러오지 못했습니다.
        </p>
      )}
      <div className="process-code__table-scroll">
        <DataGrid
          className="process-code__table"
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
          onRowPrepared={(e) => {
            if (e.rowType !== "data") return;
            const data = e.data as ProcessCode | undefined;
            e.rowElement.classList.toggle(
              "process-code__row--new",
              Boolean(data?.isNew),
            );
          }}
          onOptionChanged={(e) => {
            // D-3: batch 편집 변경 목록을 상태로 반영
            if (e.fullName?.startsWith("editing.changes")) {
              const changes = gridRef.current
                ?.instance()
                .option("editing.changes") as unknown[] | undefined;
              setPendingChanges(changes ?? []);
            }
          }}
          onCellPrepared={(e) => {
            onImmutableCellPrepared(e);
            // D-4: 저장 시도 후 선택된 행의 비어 있는 필수 셀을 빨갛게
            if (e.rowType !== "data" || !e.data || !e.column.dataField) return;
            const row = e.data as ProcessCode;
            const field = e.column.dataField;
            const empty =
              field === "routOrdSeq"
                ? row.routOrdSeq == null || Number.isNaN(row.routOrdSeq)
                : String(
                    (row as unknown as Record<string, unknown>)[field] ?? "",
                  ).trim() === "";
            // 새 행은 모두 함께 저장되므로 고르지 않은 새 행의 빈 칸도 표시한다
            const requiredError =
              showRequiredErrors &&
              (row.isNew || row.id === selectedRowKeys[0]) &&
              ["routCd", "routNm", "locCd", "routOrdSeq"].includes(field) &&
              empty;
            e.cellElement.classList.toggle(
              "cell-state--required-error",
              requiredError,
            );
          }}
          onCellClick={(e) => {
            if (e.rowType !== "data") return;
            setEditRowKey(e.key as string);
          }}
          onEditingStart={(e) => {
            // 저장된 행의 공정코드는 바꿀 수 없다. 편집 시작 자체를 막는다 —
            // onEditorPreparing 에서 막으면 칸만 편집 상태가 되어 코드가 사라져
            // 보였다 (2026-09-30).
            if (e.column?.dataField !== "routCd") return;
            const data = e.data as ProcessCode | undefined;
            if (data && !data.isNew) {
              e.cancel = true;
            }
          }}
          onRowUpdating={(e) => {
            setSourceRows((prev) =>
              prev.map((item) =>
                item.id === e.key ? { ...item, ...e.newData } : item,
              ),
            );
          }}
          onContextMenuPreparing={handleContextMenuPreparing}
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
          <Column
            dataField="routOrdSeq"
            caption="순서"
            alignment="center"
            width={80}
            dataType="number"
            allowEditing={false}
          />
          {/* 열 — 구버전 시안 4555:43768: 순서 80 · 공정코드 297 · 공정명 297 · 작업장 297 ·
              작업장코드 297 · 비고(남은 폭). 공정명·작업장·비고 글은 왼쪽 8.
              `*` 는 저장 때 검사하는 칸 중 직접 넣는 것 — 공정코드·공정명·작업장 (순서는 자동, 2026-10-14).
              순서 · 공정코드는 틀고정하지 않는다 — 화면을 확대해 가로 스크롤이 생기면 다른 칸이
              고정된 칸 밑으로 들어가 글자가 잘려 보였다 (11-16 검수 18번 "열고정 풀어야") */}
          <Column
            dataField="routCd"
            caption="공정코드"
            alignment="center"
            width={297}
            headerCellRender={({ column }) => (
              <div className="header-custom-title">
                <span>{column.caption}</span>
                <span className="required-badge">*</span>
              </div>
            )}
          />
          <Column
            dataField="routNm"
            caption="공정명"
            alignment="center"
            width={297}
            headerCellRender={({ column }) => (
              <div className="header-custom-title">
                <span>{column.caption}</span>
                <span className="required-badge">*</span>
              </div>
            )}
            cellRender={({ value }: { value: unknown }) => (
              <div className="custom-table-cell left">{String(value ?? "")}</div>
            )}
          />
          <Column
            dataField="locCd"
            caption="작업장"
            alignment="center"
            width={297}
            headerCellRender={({ column }) => (
              <div className="header-custom-title">
                <span>{column.caption}</span>
                <span className="required-badge">*</span>
              </div>
            )}
            // 조회 셀: 코드명(작업장명) 표기 — 기존 Lookup displayExpr 동작 유지
            cellRender={({ value }: { value: unknown }) => {
              const code = String(value ?? "");
              return (
                <div className="custom-table-cell left">
                  {locNameByCode.get(code) ?? code}
                </div>
              );
            }}
            // A안 편집: 코드/코드명 헤더 드롭다운 (셀에는 코드 저장)
            editCellRender={(cell) => (
              <CodeSelectBox
                data={workplaceOptions}
                value={String(cell.value ?? "")}
                onChange={(v) => {
                  cell.setValue(v);
                  // 값을 고르면 편집을 닫는다 — 닫지 않으면 셀 편집기가
                  // 다시 그려지면서 autoOpen 이 목록을 또 펼친다.
                  cell.component.closeEditCell();
                }}
                autoOpen
                loading={workplaceCodeQuery.isLoading}
              />
            )}
          />
          <Column
            caption="작업장코드"
            alignment="center"
            width={297}
            allowEditing={false}
            calculateCellValue={(row: ProcessCode) => row.locCd}
          />
          <Column
            dataField="routRmk"
            caption="비고"
            alignment="center"
            // 남은 폭을 쓰되 150 아래로는 줄지 않는다 — 폭이 없으면 가로 스크롤이 생기는 순간
            // (다른 칸의 합 1268 이 목록보다 넓을 때) 0 이 되어 칸이 통째로 사라졌다
            // (11-16 검수 18번 "가로 스크롤시에 비고 사라짐"). 1512 화면에서는 158 이라 그대로다
            minWidth={150}
            cellRender={({ value }: { value: unknown }) => (
              <div className="custom-table-cell left">{String(value ?? "")}</div>
            )}
          />
        </DataGrid>
      </div>
      <PopupInitializer
        type={popupType}
        changeType={(type) => setPopupType(type)}
        onDelete={handleDelete}
        message={popupMsg}
      />
    </div>
  );
};
