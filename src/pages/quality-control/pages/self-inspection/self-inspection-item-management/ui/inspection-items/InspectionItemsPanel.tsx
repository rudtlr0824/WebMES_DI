import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DataGrid,
  Column,
  Editing,
  LoadPanel,
  SearchPanel,
} from "devextreme-react/data-grid";
import type { DataGridRef } from "devextreme-react/data-grid";
import Guid from "devextreme/core/guid";
import { PrintIcon, SearchIcon } from "@/shared/assets/images/icons";
import { printElement } from "@/shared/lib/print-element";
import { useFilter } from "@/features/filter/model/useFilter";
import { useTabState } from "@/shared/hooks/useTabState";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import { extractApiErrorMessage } from "@/shared/lib";
import {
  useJajuInspCdList,
  useInsertJajuInspMutation,
  useUpdateJajuInspMutation,
  useDeleteJajuInspMutation,
} from "@/entities/qlt-jaju-insp-cd/api/queries";
import type { JajuInspInsRow, JajuInspUpdRow } from "@/entities/qlt-jaju-insp-cd/model/types";
import type {
  InspectionTab,
  QualitativeRow,
  QuantitativeRow,
  SelfInspectionPopupType,
} from "../../model/types";
import { InspectionGridPopups } from "./InspectionGridPopups";
import { useSelfInspectionRibbon } from "../../model/store";

type GridRow = QualitativeRow | QuantitativeRow;

const requiredHeader = (caption: string) => (
  <div className="self-inspection__required-header">
    <span>{caption}</span>
    <span className="required-badge">*</span>
  </div>
);

function toGridRow(
  r: { rn: number; inspSeq: string; itmCd: string; inspN1stClssNm: string; inspN2ndClssNm?: string | null; inspN3rdClssNm?: string | null; inspChrTrueVal: string; inspNoTolVal: string; inspMaxVal: string; inspMinVal: string; custItmCd: string; inspTpCd: "S" | "N" },
  tab: InspectionTab,
): GridRow {
  if (tab === "qualitative") {
    return {
      id: String(r.rn),
      rn: r.rn,
      inspSeq: r.inspSeq,
      itmCd: r.itmCd,
      inspN1stClssNm: r.inspN1stClssNm,
      inspN2ndClssNm: r.inspN2ndClssNm ?? "",
      inspN3rdClssNm: r.inspN3rdClssNm ?? "",
      inspChrTrueVal: r.inspChrTrueVal ?? "",
      custItmCd: r.custItmCd ?? "",
      inspTpCd: r.inspTpCd,
    } satisfies QualitativeRow;
  }
  return {
    id: String(r.rn),
    rn: r.rn,
    inspSeq: r.inspSeq,
    itmCd: r.itmCd,
    inspN1stClssNm: r.inspN1stClssNm,
    inspN2ndClssNm: r.inspN2ndClssNm ?? "",
    inspN3rdClssNm: r.inspN3rdClssNm ?? "",
    inspNoTolVal: r.inspNoTolVal ?? "",
    inspMaxVal: r.inspMaxVal ?? "",
    inspMinVal: r.inspMinVal ?? "",
    custItmCd: r.custItmCd ?? "",
    inspTpCd: r.inspTpCd,
  } satisfies QuantitativeRow;
}

function rowMatchesSearch(row: GridRow, term: string, tab: InspectionTab): boolean {
  if (!term) return true;
  const base = [String(row.rn), row.inspN1stClssNm];
  if (tab === "qualitative") {
    const q = row as QualitativeRow;
    base.push(q.inspN2ndClssNm, q.inspChrTrueVal);
  } else {
    const q = row as QuantitativeRow;
    base.push(q.inspNoTolVal, q.inspMaxVal, q.inspMinVal);
  }
  return base.join(" ").toLowerCase().includes(term);
}

export type InspectionItemsPanelProps = {
  selectedItmCd: string | null;
};

export const InspectionItemsPanel: React.FC<InspectionItemsPanelProps> = ({
  selectedItmCd,
}) => {
  // 다른 메뉴에 갔다 와도 정성적 / 정량적 탭이 남는다 (검수3 #29)
  const [tab, setTab] = useTabState<InspectionTab>("inspectionTab", "qualitative");
  const [pendingNew, setPendingNew] = useState<GridRow[]>([]);
  const [popupType, setPopupType] = useState<SelfInspectionPopupType>("initial");
  const [popupMessage, setPopupMessage] = useState("");
  const [editRowKey, setEditRowKey] = useState<string | null>(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([]);
  const [hasPendingChanges, setHasPendingChanges] = useState(false);
  const [editedCells, setEditedCells] = useState<Set<string>>(new Set());
  const [showRequiredErrors, setShowRequiredErrors] = useState(false);
  // 디테일 리스트라 헤더에 검색 + 인쇄 (유진선 2026-08-05 답변)
  const [searchVisible, setSearchVisible] = useState(false);
  const selectedKeyRef = useRef<string | null>(null);
  /** 저장 안 한 새 행 — 바뀌지 않는 콜백(선택 변경)에서 읽는다 */
  const pendingNewRef = useRef<GridRow[]>([]);
  useEffect(() => {
    pendingNewRef.current = pendingNew;
  }, [pendingNew]);
  const panelRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<DataGridRef>(null);
  const ribbonHandlersRef = useRef({
    addRow: () => {},
    deleteRow: () => {},
    save: async () => {},
  });

  const inspTpCd = tab === "qualitative" ? "S" : "N";

  const { data: serverRows = [], isFetching } = useJajuInspCdList(
    { itmCd: selectedItmCd ?? "", inspTpCd },
    !!selectedItmCd,
  );

  const insertMutation = useInsertJajuInspMutation();
  const updateMutation = useUpdateJajuInspMutation();
  const deleteMutation = useDeleteJajuInspMutation();
  const isMutating =
    insertMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending;

  useUnsavedChangesRegistration(hasPendingChanges || pendingNew.length > 0);

  useEffect(() => {
    setPendingNew([]);
    setEditedCells(new Set());
    setShowRequiredErrors(false);
    queueMicrotask(() => {
      setSelectedRowKeys([]);
      setEditRowKey(null);
      selectedKeyRef.current = null;
      gridRef.current?.instance()?.cancelEditData();
    });
  }, [tab, selectedItmCd]);

  useEffect(() => {
    selectedKeyRef.current = selectedRowKeys[0] ?? null;
  }, [selectedRowKeys]);

  useEffect(() => {
    gridRef.current?.instance()?.repaint();
  }, [editedCells, showRequiredErrors]);

  const filterValues = useFilter((s) => s.values);
  const searchTerm = useMemo(
    () => String(filterValues.search ?? "").trim().toLowerCase(),
    [filterValues.search],
  );

  const serverGridRows = useMemo(
    () => serverRows.map((r) => toGridRow(r, tab)),
    [serverRows, tab],
  );

  const displayRows = useMemo(
    () => [...serverGridRows, ...pendingNew],
    [serverGridRows, pendingNew],
  );

  const filteredRows = useMemo(
    () => displayRows.filter((r) => rowMatchesSearch(r, searchTerm, tab)),
    [displayRows, searchTerm, tab],
  );

  const activeCount = displayRows.length;

  const forceSelect = useCallback((key: string) => {
    setSelectedRowKeys([key]);
    gridRef.current?.instance()?.selectRows([key], false);
  }, []);

  /**
   * 한 행에 쌓인 저장 전 수정(배치 편집의 changes)을 버린다.
   * 저장된 행을 고치다가 다른 행으로 옮기면 예전처럼 그 수정은 버린다 — `저장` 은 고친
   * 저장된 행 가운데 고른 행만 보낸다. 새 행에는 쓰지 않는다: 새 행은 여러 줄을 채운 뒤
   * 한꺼번에 저장하므로 친 값이 남아야 한다. 예전에는 행을 옮길 때마다 표의 수정을 통째로
   * 버려(cancelEditData), 새 행에 친 값도 함께 사라졌다
   */
  const dropRowChanges = useCallback((key: string | null) => {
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
  }, []);
  const isPendingKey = (key: string | null) =>
    key != null && pendingNewRef.current.some((row) => row.id === key);

  // 추가한 행·저장을 막은 행까지 내려가 측정항목명 칸을 연다 (10-07 Q4).
  // 선택은 이 화면이 `selectedRowKeys` 로 쥐고 있어 직접 맞춘다.
  const { focusRow, onContentReady } = useGridRowFocus(gridRef);

  const handleAdd = () => {
    if (!selectedItmCd) return;
    // 누를 때마다 새 행을 붙인다. 예전에는 저장 안 한 새 행이 있으면 붙이지 않고 그 행으로
    // 돌아갔고, 그때 표의 수정을 통째로 버려 방금 친 값도 사라졌다 (11-19 "모든 메뉴에서
    // 행추가로 여러 줄"). 저장된 행을 고치던 중이었다면 그 수정만 예전처럼 버린다
    const leaving = selectedKeyRef.current;
    if (!isPendingKey(leaving)) dropRowChanges(leaving);
    setShowRequiredErrors(false);

    const key = new Guid().toString();
    const maxRn = displayRows.reduce((m, r) => Math.max(m, r.rn), 0);

    const draft: GridRow =
      tab === "qualitative"
        ? ({
            id: key,
            rn: maxRn + 1,
            inspSeq: "",
            itmCd: selectedItmCd,
            inspN1stClssNm: "",
            inspN2ndClssNm: "",
            inspN3rdClssNm: "",
            inspChrTrueVal: "",
            custItmCd: "",
            inspTpCd: "S",
            isNew: true,
          } satisfies QualitativeRow)
        : ({
            id: key,
            rn: maxRn + 1,
            inspSeq: "",
            itmCd: selectedItmCd,
            inspN1stClssNm: "",
            inspN2ndClssNm: "",
            inspN3rdClssNm: "",
            inspNoTolVal: "",
            inspMaxVal: "",
            inspMinVal: "",
            custItmCd: "",
            inspTpCd: "N",
            isNew: true,
          } satisfies QuantitativeRow);

    setPendingNew((prev) => [...prev, draft]);
    setEditRowKey(key);
    setSelectedRowKeys([key]);
    selectedKeyRef.current = key;
    focusRow(key, { select: false, edit: "inspN1stClssNm" });
  };

  const handleRowClick = (e: { rowType?: string; key?: unknown }) => {
    if (e.rowType !== "data" || e.key == null) return;
    const key = String(e.key);
    const prevSelectedKey = selectedKeyRef.current;
    if (prevSelectedKey === key) return;
    setSelectedRowKeys([key]);
    gridRef.current?.instance()?.selectRows([key], false);
    const row = displayRows.find((r) => r.id === key);
    const isNew = Boolean(row?.isNew);
    if (isNew) setEditRowKey(key);
  };

  const handleSelectionChanged = useCallback(
    (e: { selectedRowKeys: unknown[] }) => {
      const keys = (e.selectedRowKeys ?? []) as string[];
      const nextKey = keys[0] != null ? String(keys[0]) : null;
      const prevKey = selectedKeyRef.current;
      if (
        prevKey !== null &&
        nextKey !== null &&
        prevKey !== nextKey &&
        !isPendingKey(prevKey)
      ) {
        dropRowChanges(prevKey);
      }
      setSelectedRowKeys(keys);
    },
    [dropRowChanges],
  );

  const selectedKey = selectedRowKeys[0] ?? null;

  /** 화면의 행 → 등록 요청. 예전에는 빈 값을 보내 저장할 때마다 서버의 규격설명(2nd)·3rd 가 지워졌다 */
  const toInsRow = (row: GridRow, itmCd: string): JajuInspInsRow => {
    const q = row as QuantitativeRow;
    return {
      itmCd,
      inspN1stClssNm: row.inspN1stClssNm,
      inspN2ndClssNm: row.inspN2ndClssNm ?? "",
      inspN3rdClssNm: row.inspN3rdClssNm ?? "",
      inspTpCd: tab === "qualitative" ? "S" : "N",
      inspChrTrueVal: tab === "qualitative" ? (row as QualitativeRow).inspChrTrueVal : "",
      inspMinVal: tab === "quantitative" ? (Number(q.inspMinVal) || 0) : 0,
      inspMaxVal: tab === "quantitative" ? (Number(q.inspMaxVal) || 0) : 0,
      inspNoTolVal: tab === "quantitative" ? (Number(q.inspNoTolVal) || 0) : 0,
      inspOrdSeq: row.rn,
      custItmCd: "",
    };
  };
  /** 화면의 행 → 수정 요청 */
  const toUpdRow = (row: GridRow): JajuInspUpdRow => {
    const q = row as QuantitativeRow;
    return {
      itmCd: row.itmCd,
      inspSeq: Number(row.inspSeq),
      inspN1stClssNm: row.inspN1stClssNm,
      inspN2ndClssNm: row.inspN2ndClssNm ?? "",
      inspN3rdClssNm: row.inspN3rdClssNm ?? "",
      inspTpCd: tab === "qualitative" ? "S" : "N",
      inspChrTrueVal: tab === "qualitative" ? (row as QualitativeRow).inspChrTrueVal : "",
      inspMinVal: tab === "quantitative" ? (Number(q.inspMinVal) || 0) : 0,
      inspMaxVal: tab === "quantitative" ? (Number(q.inspMaxVal) || 0) : 0,
      inspNoTolVal: tab === "quantitative" ? (Number(q.inspNoTolVal) || 0) : 0,
      inspOrdSeq: row.rn,
      custItmCd: row.custItmCd ?? "",
    };
  };

  /**
   * 리본 `저장` — 새 행은 모두, 저장된 행은 고친 행을 보낸다. 예전에는 고른 행 하나만
   * 저장했다 (새 행이 한 줄뿐이었다). 등록 API 는 한 줄씩 받으므로 새 행마다 요청을 보낸다
   */
  const handleSaveEditData = async () => {
    if (!selectedItmCd) return;
    const grid = gridRef.current?.instance();
    if (!grid) return;

    // 표에 쌓인 수정 — 아래 saveEditData 가 비우기 전에 읽는다
    const changes = (
      (grid.option("editing.changes") ?? []) as Array<{
        key?: unknown;
        type?: string;
        data?: Record<string, unknown>;
      }>
    ).filter((change) => change.type === "update" && change.key != null);
    const changeByKey = new Map(
      changes.map((change) => [String(change.key), change.data ?? {}]),
    );
    const withChanges = (row: GridRow) =>
      ({ ...row, ...(changeByKey.get(row.id) ?? {}) }) as GridRow;
    const newRows = pendingNew.map(withChanges);
    // 저장된 행의 수정은 다른 행으로 옮기면 버려지므로 보통 고른 행 하나다
    const editedRows = serverGridRows
      .filter((row) => changeByKey.has(row.id))
      .map(withChanges);
    if (newRows.length === 0 && editedRows.length === 0) return;

    // 비어 있는 필수 칸은 보내기 전에 막는다 — 표의 수정은 그대로 둔다
    const missing = [...newRows, ...editedRows].find(
      (row) => !String(row.inspN1stClssNm ?? "").trim(),
    );
    if (missing) {
      setShowRequiredErrors(true);
      setPopupMessage("[측정항목명]을 입력해주세요.");
      setPopupType("save-required");
      forceSelect(missing.id);
      setEditRowKey(missing.id);
      // 팝업을 닫으면 측정항목명 칸에 커서가 간다
      focusRow(missing.id, { select: false, edit: "inspN1stClssNm" });
      return;
    }

    // 친 값을 행 데이터에 반영한다 (새 행은 onRowUpdating 이 pendingNew 에 합친다)
    await grid.saveEditData();

    /** 지금 보내고 있는 행 — 서버가 거절하면 어느 행인지 알려 준다 */
    let sending: GridRow | null = null;
    try {
      for (const row of newRows) {
        sending = row;
        await insertMutation.mutateAsync(toInsRow(row, selectedItmCd));
        // 들어간 줄은 바로 새 행에서 뺀다 — 재조회로 저장된 행이 내려오고, 중간에 다른 줄이
        // 거절돼도 다음 저장 때 다시 보내지 않는다
        const savedId = row.id;
        setPendingNew((prev) => prev.filter((r) => r.id !== savedId));
      }
      for (const row of editedRows) {
        sending = row;
        await updateMutation.mutateAsync(toUpdRow(row));
      }
    } catch (error) {
      // 앞의 줄은 저장됐고, 거절된 줄과 그 뒤의 새 행은 화면에 남는다
      const failed = sending as GridRow | null;
      const reason = extractApiErrorMessage(error, "저장 중 오류가 발생했습니다.");
      const name = String(failed?.inspN1stClssNm ?? "").trim();
      setPopupMessage(name ? `${reason} [${name}]` : reason);
      setPopupType("message");
      return;
    }

    // 고른 행이 새 행이었으면 재조회로 키가 바뀐다 — 선택을 비운다
    const sel = selectedKey != null ? String(selectedKey) : null;
    if (sel && serverGridRows.some((row) => row.id === sel)) {
      forceSelect(sel);
    } else {
      setSelectedRowKeys([]);
      selectedKeyRef.current = null;
    }
    setEditRowKey(null);
    setHasPendingChanges(false);
    setEditedCells(new Set());
    setShowRequiredErrors(false);
    setPopupType("save-done");
  };

  const handleDelete = async () => {
    if (!selectedItmCd || selectedRowKeys.length === 0) {
      setPopupMessage("삭제할 행을 선택해주세요.");
      setPopupType("message");
      throw new Error("no-selection");
    }

    const key = String(selectedRowKeys[0]);
    const isPending = pendingNew.some((r) => r.id === key);

    if (isPending) {
      // 표에 쌓인 그 행의 수정도 함께 지운다 — 없는 행의 수정이 남으면 저장 때 걸린다
      dropRowChanges(key);
      setPendingNew((prev) => prev.filter((r) => r.id !== key));
    } else {
      const row = serverGridRows.find((r) => r.id === key);
      if (!row) {
        setPopupMessage("선택한 행을 찾을 수 없습니다.");
        setPopupType("message");
        throw new Error("no-row");
      }
      try {
        await deleteMutation.mutateAsync({
          itmCd: row.itmCd,
          inspSeq: row.inspSeq,
          custItmCd: row.custItmCd ?? "",
          inspTpCd: row.inspTpCd,
        });
      } catch {
        setPopupMessage("삭제 중 오류가 발생했습니다.");
        setPopupType("message");
        throw new Error("delete-failed");
      }
    }

    setSelectedRowKeys([]);
    setEditRowKey(null);
  };

  const handleDeleteClick = () => {
    if (selectedRowKeys.length === 0) return;
    setPopupType("delete-ask");
  };

  const isSaveDisabled =
    (selectedKey == null && pendingNew.length === 0) ||
    !selectedItmCd ||
    isMutating;
  const isDeleteDisabled = selectedKey == null || !selectedItmCd || isMutating;

  ribbonHandlersRef.current = {
    addRow: handleAdd,
    deleteRow: handleDeleteClick,
    save: handleSaveEditData,
  };

  useEffect(() => {
    useSelfInspectionRibbon.getState().setInspection({
      addRow: () => ribbonHandlersRef.current.addRow(),
      deleteRow: () => ribbonHandlersRef.current.deleteRow(),
      save: () => ribbonHandlersRef.current.save(),
      canAdd: Boolean(selectedItmCd) && !isMutating,
      canDelete: !isDeleteDisabled,
      canSave: !isSaveDisabled,
    });
    return () => useSelfInspectionRibbon.getState().setInspection(null);
  }, [isDeleteDisabled, isMutating, isSaveDisabled, selectedItmCd]);

  return (
    <div className="self-inspection__inspection-panel" ref={panelRef}>
      {/* VER.4 탭 ([1304] 시안 7402:148658, 유진선 2026-10-27) + 전체 N건 줄.
          예전에는 VER.3 6098:50999 의 회색 폴더 탭이었다 */}
      <div className="panel-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "qualitative"}
          className={`panel-tabs__tab${tab === "qualitative" ? " is-active" : ""}`}
          onClick={() => setTab("qualitative")}
        >
          정성적 검사
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "quantitative"}
          className={`panel-tabs__tab${tab === "quantitative" ? " is-active" : ""}`}
          onClick={() => setTab("quantitative")}
        >
          정량적 검사
        </button>
      </div>
      {/* 시안의 `Lable/Default` 는 제목 없이 건수 + 검색/인쇄 아이콘을 갖는다 —
          제목 자리는 위의 폴더 탭이 대신한다 (Figma 6098:51210) */}
      <div className="self-inspection__inspection-countbar">
        <p className="self-inspection__inspection-count">
          <span>전체</span>
          <span>{activeCount}</span>
          <span>건</span>
        </p>
        <div className="panel__header-actions">
          <button
            type="button"
            className={`panel__header-icon-btn ${searchVisible ? "panel__header-icon-btn--active" : ""}`}
            onClick={() => setSearchVisible((prev) => !prev)}
            title="검색"
            aria-label="검색"
            aria-pressed={searchVisible}
          >
            <SearchIcon />
          </button>
          <button
            type="button"
            className="panel__header-icon-btn"
            onClick={() => printElement(panelRef.current)}
            title="인쇄"
            aria-label="인쇄"
          >
            <PrintIcon />
          </button>
        </div>
      </div>
      <div className="self-inspection__inspection-scroll">
        <div className="self-inspection__inspection-table-wrap">
          <DataGrid
            key={`${selectedItmCd ?? "none"}-${tab}`}
            ref={gridRef}
            className={`self-inspection__inspection-grid ${searchVisible ? "grid--search-visible" : ""}`}
            dataSource={filteredRows}
            showBorders
            keyExpr="id"
            onContentReady={onContentReady}
            showRowLines
            showColumnLines
            allowColumnResizing
            columnAutoWidth={false}
            height="100%"
            paging={{ enabled: false }}
            selectedRowKeys={selectedRowKeys}
            selection={{ mode: "single" }}
            onSelectionChanged={handleSelectionChanged}
            onRowClick={handleRowClick}
            onCellClick={(e) => {
              if (e.rowType !== "data" || e.key == null) return;
              const key = String(e.key);
              // 새 행은 어느 줄이든 한 번 눌러 편집한다 (저장된 행은 두 번)
              if ((e.data as GridRow | undefined)?.isNew) {
                if (selectedKeyRef.current !== key) forceSelect(key);
                setEditRowKey(key);
                const g = gridRef.current?.instance();
                if (
                  typeof e.rowIndex === "number" &&
                  typeof e.columnIndex === "number"
                ) {
                  g?.editCell(e.rowIndex, e.columnIndex);
                }
              }
            }}
            onCellDblClick={(e) => {
              if (e.rowType !== "data" || e.key == null) return;
              const key = String(e.key);
              if (selectedKeyRef.current !== key) return;
              setEditRowKey(key);
            }}
            onRowPrepared={(e) => {
              if (e.rowType !== "data") return;
              const data = e.data as GridRow | undefined;
              // 저장 안 한 새 행은 모두 파란 테두리
              e.rowElement.classList.toggle(
                "self-inspection__inspection-row--new",
                Boolean(data?.isNew),
              );
            }}
            onRowUpdating={(e) => {
              const key = String(e.key);
              const isPending = pendingNew.some((r) => r.id === key);
              if (isPending) {
                setPendingNew((prev) =>
                  prev.map((r) =>
                    r.id === key ? { ...r, ...(e.newData as object) } : r,
                  ),
                );
              }
            }}
            onCellPrepared={(e) => {
              if (
                e.rowType !== "data" ||
                !e.data ||
                !e.column.dataField
              ) {
                return;
              }
              const row = e.data as GridRow;
              const field = e.column.dataField;
              e.cellElement.classList.toggle(
                "cell-state--edited",
                editedCells.has(`${row.id}:${field}`),
              );
              e.cellElement.classList.toggle(
                "cell-state--required-error",
                showRequiredErrors &&
                  field === "inspN1stClssNm" &&
                  !String(row.inspN1stClssNm ?? "").trim(),
              );
            }}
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
            <LoadPanel enabled={isFetching} showPane text="불러오는 중..." />
            <SearchPanel
              visible={searchVisible}
              width={220}
              placeholder="검색"
            />
            <Editing
              mode="batch"
              allowAdding={false}
              allowDeleting={false}
              allowUpdating
              confirmDelete={false}
              useIcons
              newRowPosition="last"
              startEditAction="dblClick"
              editRowKey={editRowKey}
              onEditRowKeyChange={setEditRowKey}
            />
            {tab === "qualitative" ? (
              <>
                {/* 시안 6098:50771 — 순번 80 · 측정항목명 250 · 규격설명 나머지 · 기준범위 250.
                    규격설명은 06-04 API 연결 때 빠졌던 칸 (inspN2ndClssNm, 편집 가능) */}
                <Column
                  dataField="rn"
                  caption="순번"
                  alignment="center"
                  width={80}
                  allowEditing={false}
                />
                <Column
                  dataField="inspN1stClssNm"
                  caption="측정항목명"
                  alignment="center"
                  width={250}
                  headerCellRender={() => requiredHeader("측정항목명")}
                cellRender={({ value }) => (
                  <div className="custom-table-cell left">{value}</div>
                )}
                />
                <Column
                  dataField="inspN2ndClssNm"
                  caption="규격설명"
                  alignment="center"
                  cellRender={({ value }) => (
                    <div className="custom-table-cell left">{value}</div>
                  )}
                />
                <Column
                  dataField="inspChrTrueVal"
                  caption="기준범위"
                  alignment="center"
                  width={250}
                />
              </>
            ) : (
              <>
                <Column
                  dataField="rn"
                  caption="순번"
                  alignment="center"
                  width="7.5%"
                  minWidth={96}
                  allowEditing={false}
                />
                <Column
                  dataField="inspN1stClssNm"
                  caption="측정항목명"
                  alignment="center"
                  width="22.5%"
                  headerCellRender={() => requiredHeader("측정항목명")}
                cellRender={({ value }) => (
                  <div className="custom-table-cell left">{value}</div>
                )}
                />
                <Column
                  dataField="inspNoTolVal"
                  caption="기준치"
                  alignment="center"
                  width="23.3%"
                />
                <Column
                  dataField="inspMaxVal"
                  caption="상한 (+)"
                  alignment="center"
                  width="23.35%"
                />
                <Column
                  dataField="inspMinVal"
                  caption="하한 (-)"
                  alignment="center"
                  width="23.35%"
                />
              </>
            )}
          </DataGrid>
        </div>
      </div>
      <InspectionGridPopups
        type={popupType}
        changeType={setPopupType}
        onDelete={handleDelete}
        message={popupMessage}
      />
    </div>
  );
};
