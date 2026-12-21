import "./styles.scss";
import {
  DataGrid,
  Column,
  Editing,
  Selection,
  type DataGridRef,
} from "devextreme-react/data-grid";
import type {
  CellPreparedEvent,
  ContentReadyEvent,
  OptionChangedEvent,
  RowPreparedEvent,
  SelectionChangedEvent,
} from "devextreme/ui/data_grid";
import { ConfirmPopup, isRowInUse, PanelHeader } from "@/shared";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Guid from "devextreme/core/guid";
import { useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import {
  clearStaleSelection,
  useGridRowFocus,
} from "@/shared/hooks/useGridRowFocus";
import {
  useItemRepListQuery,
  useItemRepInsertMutation,
  useItemRepUpdateMutation,
  useItemRepDeleteMutation,
} from "../api/queries";
import { extractApiErrorMessage } from "@/shared/lib";
import { useTabStateWhen } from "@/shared/hooks/useTabState";

type ItemRepRow = {
  rowKey: string;
  isNew?: boolean;
  carTpCd: string;
  carTpNm: string;
  carTpSubNm: string;
  deltFlg: string;
};

const rowSig = (r: ItemRepRow) =>
  JSON.stringify({ carTpNm: r.carTpNm ?? "", carTpSubNm: r.carTpSubNm ?? "" });

/**
 * 입력하는 즉시 그리드에 넣는다 (`input`) — 기본(`change`)은 칸을 나가야 값이 들어가,
 * 저장된 행을 고치는 동안에는 `저장` 이 꺼진 채로 보였다. 그런데 그 상태로 눌러도 저장은
 * 됐다: 누르는 순간 칸이 닫히며 값이 들어가 버튼이 켜졌기 때문이다 (하산 2026-11-18
 * 수정사항 9쪽). [1400] 계획생산 작업지시의 EnableImmediatePosting 과 같은 처리
 */
const IMMEDIATE = { valueChangeEvent: "input" } as const;

/** 미사용 행은 흐리게 */
const markUnusedRow = (e: RowPreparedEvent<ItemRepRow, string>) => {
  if (e.rowType !== "data") return;
  e.rowElement.classList.toggle("row-disabled", !isRowInUse(e.data?.deltFlg));
};

export const ProductGroupTable = () => {
  const gridRef = useRef<DataGridRef>(null);
  const listQuery = useItemRepListQuery();
  const insertMutation = useItemRepInsertMutation();
  const updateMutation = useItemRepUpdateMutation();
  const deleteMutation = useItemRepDeleteMutation();

  const [rows, setRows] = useState<ItemRepRow[]>([]);
  // 고른 행은 탭에 기억한다 — 다른 메뉴에 갔다 오면 선택이 풀렸다 (하산 2026-11-10).
  // 저장 전 새 행은 돌아오면 없으므로 남기지 않는다
  const [selectedRowKeys, setSelectedRowKeys] = useTabStateWhen<string[]>(
    "selectedRowKeys",
    [],
    (keys) => !keys.some((key) => rows.find((row) => row.rowKey === key)?.isNew),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [popup, setPopup] = useState<string | null>(null);
  const [deleteAsk, setDeleteAsk] = useState(false);
  // D-4: 저장 시도에서 필수값이 빈 셀을 빨갛게 표시
  const [showRequiredErrors, setShowRequiredErrors] = useState(false);
  // D-3: batch 편집의 미커밋 변경 (editing.changes 옵션을 그대로 반영)
  const [pendingChanges, setPendingChanges] = useState<unknown[]>([]);
  const originalRef = useRef<Map<string, string>>(new Map());

  const searchTerm = useFilter((s) =>
    String(s.values.search ?? "")
      .trim()
      .toLowerCase(),
  );

  // 신규(추가) 행은 항상 노출, 기존 행은 품번/품명/비고로 필터
  const displayRows = useMemo(() => {
    if (!searchTerm) return rows;
    return rows.filter(
      (r) =>
        r.isNew ||
        r.carTpCd.toLowerCase().includes(searchTerm) ||
        r.carTpNm.toLowerCase().includes(searchTerm) ||
        r.carTpSubNm.toLowerCase().includes(searchTerm),
    );
  }, [rows, searchTerm]);
  const { focusRow, onContentReady: applyRowFocus } = useGridRowFocus(gridRef);

  // 편집을 닫으며 다시 그려진 행에 선택 색이 남으면 지운다 — 두 번 눌러 편집을 연 뒤 다른
  // 행을 누르면 선택 행이 여럿으로 보였다 (품목그룹관리와 같은 문제, 2026-12-03 점검)
  const handleFocusContentReady = useCallback(
    (e: ContentReadyEvent<ItemRepRow, string>) => {
      applyRowFocus();
      clearStaleSelection(e.component);
    },
    [applyRowFocus],
  );

  useEffect(() => {
    // 받기 전에는 건드리지 않는다 — 빈 목록으로 거르면 탭에 기억한 선택이 지워진다
    if (!listQuery.data) return;
    const mapped: ItemRepRow[] = listQuery.data.map((d, i) => ({
      rowKey: `${d.carTpCd ?? i}`,
      carTpCd: d.carTpCd ?? "",
      carTpNm: d.carTpNm ?? "",
      carTpSubNm: d.carTpSubNm ?? "",
      deltFlg: d.deltFlg ?? "N",
    }));
    const map = new Map<string, string>();
    mapped.forEach((r) => map.set(r.rowKey, rowSig(r)));
    originalRef.current = map;
    setRows(mapped);
    // 재조회 뒤에도 남아 있는 행이면 선택을 유지한다 (저장한 행을 놓치지 않게)
    setSelectedRowKeys((prev) => prev.filter((k) => map.has(k)));
  }, [listQuery.data]);

  const handleAdd = () => {
    const key = new Guid().toString();
    setRows((prev) => [
      ...prev,
      {
        rowKey: key,
        isNew: true,
        carTpCd: "",
        carTpNm: "",
        carTpSubNm: "",
        deltFlg: "N",
      },
    ]);
    setSelectedRowKeys([key]);
    // 목록 맨 아래에 붙으므로 그 행까지 내려가 품번 칸을 연다.
    // 예전엔 `editRowKey` 로 열려고 했는데, 그 옵션은 row/form 편집 전용이라
    // 이 그리드(batch)에서는 아무 일도 없었다 (2026-09-10 지적, 8.1)
    focusRow(key, { edit: "carTpCd" });
  };

  const handleSave = async () => {
    if (isSaving) return;
    const grid = gridRef.current?.instance();
    await grid?.saveEditData();
    const current = (grid?.getDataSource().items() as ItemRepRow[]) ?? rows;

    const newRows = current.filter((r) => r.isNew);
    const editedRows = current.filter(
      (r) => !r.isNew && originalRef.current.get(r.rowKey) !== rowSig(r),
    );

    // 필수: 품번 / 품명
    const invalid = newRows.find((r) => !r.carTpCd.trim() || !r.carTpNm.trim());
    if (invalid) {
      // D-4: 비어 있는 필수 셀을 빨갛게 표시
      setShowRequiredErrors(true);
      grid?.repaint();
      setPopup("품번과 품명을 입력해주세요.");
      // 팝업을 닫으면 비어 있던 칸에 커서가 간다
      focusRow(invalid.rowKey, {
        edit: invalid.carTpCd.trim() ? "carTpNm" : "carTpCd",
      });
      return;
    }
    setShowRequiredErrors(false);
    if (newRows.length === 0 && editedRows.length === 0) return;

    setIsSaving(true);
    try {
      // 백엔드는 HTTP 200 이어도 result<=0 으로 실패를 반환한다
      // (예: "이미 존재하는 품목군 코드입니다"). result 를 반드시 확인한다.
      const failures: string[] = [];
      for (const r of newRows) {
        const res = await insertMutation.mutateAsync({
          carTpCd: r.carTpCd.trim(),
          carTpNm: r.carTpNm.trim(),
          carTpSubNm: r.carTpSubNm.trim(),
          coCd: "",
          deltFlg: "N",
        });
        if (!res || res.result <= 0) {
          failures.push(res?.message || `${r.carTpCd} 저장 실패`);
        }
      }
      for (const r of editedRows) {
        const res = await updateMutation.mutateAsync({
          carTpCd: r.carTpCd.trim(),
          carTpNm: r.carTpNm.trim(),
          carTpSubNm: r.carTpSubNm.trim(),
          coCd: "",
          deltFlg: "N",
        });
        if (!res || res.result <= 0) {
          failures.push(res?.message || `${r.carTpCd} 저장 실패`);
        }
      }
      // 저장한 행(선택 중이던 행, 없으면 마지막 행)을 재조회 뒤 다시 선택하고
      // 그 위치까지 스크롤한다 — 새 행의 키는 임시 키 → 품번으로 바뀐다
      const savedRows = [...newRows, ...editedRows];
      const focusTarget =
        savedRows.find((r) => r.rowKey === selectedRowKeys[0]) ??
        savedRows[savedRows.length - 1];
      if (focusTarget) focusRow(focusTarget.carTpCd.trim());
      // 서버 기준으로 목록을 다시 불러와 미저장(phantom) 행을 정리한다
      await listQuery.refetch();
      setPopup(failures.length > 0 ? failures.join("\n") : "저장되었습니다.");
    } catch (error) {
      setPopup(extractApiErrorMessage(error, "저장에 실패했습니다."));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    setDeleteAsk(false);
    const key = selectedRowKeys[0];
    const row = rows.find((r) => r.rowKey === key);
    if (!row) return;
    if (row.isNew) {
      setRows((prev) => prev.filter((r) => r.rowKey !== key));
      setSelectedRowKeys([]);
      return;
    }
    try {
      await deleteMutation.mutateAsync(row.carTpCd.trim());
      setSelectedRowKeys([]);
    } catch (error) {
      setPopup(extractApiErrorMessage(error, "삭제에 실패했습니다."));
    }
  };

  const isActionDisabled = selectedRowKeys.length === 0;

  // D-3: 신규 행이 있거나 batch 편집에 미커밋 변경이 있으면 dirty
  const isDirty = useMemo(
    () => pendingChanges.length > 0 || rows.some((r) => r.isNew),
    [pendingChanges, rows],
  );
  useUnsavedChangesRegistration(isDirty);

  // 그리드 이벤트 핸들러는 렌더마다 새로 만들지 않는다 — 치는 동안 `저장` 을 켜려면 글자마다
  // 화면이 다시 그려지는데, 그때 핸들러가 새것이면 열려 있던 입력 칸이 포커스를 잃어 두 번째
  // 글자부터 들어가지 않았다
  const handleSelectionChanged = useCallback(
    (e: SelectionChangedEvent<ItemRepRow, string>) =>
      setSelectedRowKeys(e.selectedRowKeys ?? []),
    [setSelectedRowKeys],
  );

  const handleOptionChanged = useCallback(
    (e: OptionChangedEvent<ItemRepRow, string>) => {
      // D-3: batch 편집 변경 목록을 상태로 반영 (저장 버튼 활성화 근거)
      if (e.fullName?.startsWith("editing.changes")) {
        const changes = gridRef.current
          ?.instance()
          .option("editing.changes") as unknown[] | undefined;
        setPendingChanges(changes ?? []);
      }
    },
    [],
  );

  const handleCellPrepared = useCallback(
    (e: CellPreparedEvent<ItemRepRow, string>) => {
      // D-4: 저장 시도 후 비어 있는 필수 셀(신규 행 품번/품명)을 빨갛게
      if (e.rowType !== "data" || !e.data || !e.column.dataField) return;
      const row = e.data;
      const field = e.column.dataField as keyof ItemRepRow;
      const requiredError =
        showRequiredErrors &&
        Boolean(row.isNew) &&
        (field === "carTpCd" || field === "carTpNm") &&
        String(row[field] ?? "").trim() === "";
      e.cellElement.classList.toggle(
        "cell-state--required-error",
        requiredError,
      );
    },
    [showRequiredErrors],
  );

  // VER.3: 추가/삭제/저장 버튼을 공통 리본으로 이전 (핸들러는 이 화면에 그대로 유지).
  // 저장은 항상 맨 오른쪽 (유진선 2026-08-08)
  useRegisterRibbon([
    { key: "add", onClick: handleAdd },
    {
      key: "delete",
      onClick: () => setDeleteAsk(true),
      disabled: isActionDisabled,
    },
    // 인쇄 — 리본 인쇄는 화면 전체 ([1101] 품목그룹관리와 같은 자리, 2026-10-13)
    { key: "print", onClick: () => window.print() },
    {
      key: "save",
      // D-3: 변경된 내용이 있을 때만 저장 활성화
      onClick: () => void handleSave(),
      disabled: isSaving || !isDirty,
    },
  ]);

  return (
    <div className="product-group__table-wrapper product-group-registration panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      {/* 구버전 시안(3347:29266)에는 제목 없이 `전체 N건` 만 있다 — VER.3 목록 머리글 틀대로
          화면 이름을 붙인다 ([1100] `품목 목록` 과 같게, 2026-10-13 결정) */}
      <PanelHeader
        title="품목군 목록"
        count={listQuery.isLoading ? "…" : displayRows.length}
      />
      <div className="product-group__table-scroll">
        <DataGrid<ItemRepRow, string>
          ref={gridRef}
          className="product-group__table"
          height="100%"
          dataSource={displayRows}
          keyExpr="rowKey"
          showBorders
          showRowLines
          showColumnLines
          allowColumnResizing
          paging={{ enabled: false }}
          selectedRowKeys={selectedRowKeys}
          onContentReady={handleFocusContentReady}
          onSelectionChanged={handleSelectionChanged}
          onRowPrepared={markUnusedRow}
          onOptionChanged={handleOptionChanged}
          onCellPrepared={handleCellPrepared}
        >
          <Selection mode="single" />
          <Editing
            mode="batch"
            allowAdding={false}
            allowDeleting={false}
            allowUpdating
            useIcons={false}
            startEditAction="dblClick"
          />
          {/* 열 — 구버전 시안 3347:29266: 품번 120 (가운데) · 품명 300 · 비고 (남은 폭), 글은 왼쪽 8.
              `*` 는 저장 때 실제로 검사하는 품번·품명에 단다 (시안은 품명·비고, 2026-10-13 결정) */}
          <Column
            dataField="carTpCd"
            caption="품번"
            alignment="center"
            width={120}
            headerCellRender={({ column }) => (
              <div className="header-custom-title">
                <span>{column.caption}</span>
                <span className="required-badge">*</span>
              </div>
            )}
            fixed
            fixedPosition="left"
            editCellRender={(cell) => {
              const row = cell.data as ItemRepRow;
              // 수정 시 품번은 읽기전용, 신규 행만 입력
              if (!row?.isNew) return <span>{cell.value ?? ""}</span>;
              return (
                <input
                  autoFocus
                  defaultValue={cell.value ?? ""}
                  // 타이핑마다 setValue 를 부르면 셀이 다시 그려지며 포커스가
                  // 빠져 한 글자도 못 치는 것처럼 보였다 — 다 치고 나서 넘긴다
                  onBlur={(e) => cell.setValue?.(e.target.value)}
                  style={{
                    width: "100%",
                    height: "100%",
                    border: "none",
                    outline: "none",
                    textAlign: "center",
                    background: "transparent",
                  }}
                />
              );
            }}
          />
          <Column
            dataField="carTpNm"
            caption="품명"
            alignment="center"
            width={300}
            editorOptions={IMMEDIATE}
            headerCellRender={({ column }) => (
              <div className="header-custom-title">
                <span>{column.caption}</span>
                <span className="required-badge">*</span>
              </div>
            )}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="carTpSubNm"
            caption="비고"
            alignment="center"
            editorOptions={IMMEDIATE}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
        </DataGrid>
      </div>

      {deleteAsk && (
        <ConfirmPopup
          isOpen
          text="삭제하시겠습니까?"
          btnCount="double"
          cancelText="취소"
          okText="확인"
          onCancel={() => setDeleteAsk(false)}
          onConfirm={() => void handleDeleteConfirm()}
        />
      )}
      {popup && (
        <ConfirmPopup
          isOpen
          text={popup}
          btnCount="single"
          okText="확인"
          onConfirm={() => setPopup(null)}
          onCancel={() => setPopup(null)}
        />
      )}
    </div>
  );
};
