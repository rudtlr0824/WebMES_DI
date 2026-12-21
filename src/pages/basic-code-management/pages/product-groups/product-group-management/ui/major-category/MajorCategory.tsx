import {
  CodeSelectBox,
  ConfirmPopup,
  isRowInUse,
  PanelHeader,
  SwitchButton,
  toCodeOptions,
} from "@/shared";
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
  RowPreparedEvent,
} from "devextreme/ui/data_grid";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { Guid } from "devextreme/common";
import { toast } from "sonner";
import { extractApiErrorMessage } from "@/shared/lib";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import {
  clearStaleSelection,
  useGridRowFocus,
} from "@/shared/hooks/useGridRowFocus";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import { useSysCodeByClass } from "@/entities/sys-code";
import { useProductGroupManagementStore } from "../../model/store";
import {
  useItemGroupMajorQuery,
  useCreateItemGroupMutation,
  useUpdateItemGroupMutation,
} from "../../api/queries";

/** 그룹구분 = 시스템분류코드 L-001 */
const CLSS_TP_CD = "L-001";

const toDeltFlg = (inUse: boolean) => (inUse ? "N" : "Y");

type MajorRow = {
  rowKey: string;
  isNew?: boolean;
  itmGrpCd: string;
  itmGrpNm: string;
  itmGrpClssCd: string;
  deltFlg: string;
};

const MAJOR_REQUIRED_FIELDS = new Map<keyof MajorRow, string>([
  ["itmGrpCd", "대분류코드"],
  ["itmGrpNm", "설명"],
  ["itmGrpClssCd", "그룹구분"],
]);

const rowSig = (r: MajorRow) =>
  JSON.stringify({
    itmGrpNm: r.itmGrpNm ?? "",
    itmGrpClssCd: r.itmGrpClssCd ?? "",
    deltFlg: toDeltFlg(isRowInUse(r.deltFlg)),
  });

/** 저장 요청 본문 — 대분류는 부모가 'T' */
const toPayload = (r: MajorRow) => ({
  itmGrpCd: r.itmGrpCd,
  itmGrpNm: r.itmGrpNm,
  itmGrpClssCd: r.itmGrpClssCd,
  prntItmGrpCd: "T",
  deltFlg: toDeltFlg(isRowInUse(r.deltFlg)),
});

/** 비어 있는 첫 필수 칸 */
const findMissingField = (row: MajorRow) =>
  Array.from(MAJOR_REQUIRED_FIELDS.entries())
    .map(([field, caption]) => ({ rowKey: row.rowKey, field, caption }))
    .find(({ field }) => String(row[field] ?? "").trim() === "");

/**
 * 미사용 행을 흐리게. 바뀌지 않는 함수로 둔다 — 렌더마다 새 함수를 주면 DevExtreme 가
 * 표를 통째로 다시 그려, 자동 저장이 끝나는 순간 열어 둔 다른 칸의 커서가 사라진다
 */
const markUnusedRow = (e: RowPreparedEvent<MajorRow, string>) => {
  if (e.rowType !== "data") return;
  // toggle — add 만 하면 사용으로 되돌린 행에 흐린 색이 남는다
  e.rowElement?.classList.toggle("row-disabled", !isRowInUse(e.data?.deltFlg));
};

export const ProductMajorCategory = () => {
  const search = useProductGroupManagementStore((s) => s.search);
  const queryTick = useProductGroupManagementStore((s) => s.queryTick);
  const selectMajor = useProductGroupManagementStore((s) => s.selectMajor);
  const selectedMajorCode = useProductGroupManagementStore(
    (s) => s.selectedMajorCode,
  );
  const setMasterRibbon = useProductGroupManagementStore(
    (s) => s.setMasterRibbon,
  );

  const { data, refetch } = useItemGroupMajorQuery();
  const sysCodeQuery = useSysCodeByClass(CLSS_TP_CD);
  const createMutation = useCreateItemGroupMutation();
  const updateMutation = useUpdateItemGroupMutation();

  const gridRef = useRef<DataGridRef>(null);
  const [rows, setRows] = useState<MajorRow[]>([]);
  /**
   * 칸을 고치면 올리는 번호. 그리드는 고친 값을 `rows` 의 그 행 객체에 바로 써 넣는다 — 배열은
   * 그대로 두고 이 번호만 올려 자동 저장 · `저장` 버튼(isDirty)을 다시 본다. 예전에는 그때
   * `rows` 를 새 배열로 바꿔 그리드가 목록을 처음부터 다시 실었고, Tab 으로 방금 연 다음 칸의
   * 편집기가 다시 만들어지며 커서를 잃었다 ([1003] 시스템분류코드 대분류와 같은 처리)
   */
  const [rowsVersion, bumpRowsVersion] = useReducer((n: number) => n + 1, 0);
  const [editRowKey, setEditRowKey] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showRequiredErrors, setShowRequiredErrors] = useState(false);
  const originalRef = useRef<Map<string, string>>(new Map());
  const originalRowsRef = useRef<Map<string, MajorRow>>(new Map());
  /** 자동 저장이 끝나면 올린다 — 기준값(ref)이 바뀐 것을 dirty 계산에 알린다 */
  const [savedVersion, bumpSavedVersion] = useReducer((n: number) => n + 1, 0);
  /** 값이 바뀌어 자동 저장을 기다리는 저장된 행 — 상태에 반영된 뒤(effect) 보낸다 */
  const autoSaveKeysRef = useRef(new Set<string>());
  /** 자동 저장은 하나씩 차례로 보낸다 */
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  /** 리본 `저장` 이 도는 동안에는 그쪽이 모든 변경을 보낸다 */
  const ribbonSaveRef = useRef(false);

  // 조회 버튼 → 재조회
  useEffect(() => {
    if (queryTick > 0) void refetch();
  }, [queryTick, refetch]);

  // 서버 데이터 → 행 매핑 (드래프트 유지)
  useEffect(() => {
    const mapped: MajorRow[] = (data ?? []).map((d, i) => ({
      rowKey: `${d.itmGrpCd ?? d.n1stItmGrpCd ?? i}`,
      itmGrpCd: d.itmGrpCd ?? d.n1stItmGrpCd ?? "",
      itmGrpNm: d.itmGrpNm ?? d.n1stItmGrpNm ?? "",
      itmGrpClssCd: d.itmGrpClssCd ?? "",
      deltFlg: d.deltFlg ?? "N",
    }));
    const before = originalRef.current;
    const map = new Map<string, string>();
    mapped.forEach((r) => map.set(r.rowKey, rowSig(r)));
    originalRef.current = map;
    originalRowsRef.current = new Map(
      mapped.map((row) => [row.rowKey, { ...row }]),
    );
    setRows((prev) => {
      const localByKey = new Map(prev.map((r) => [r.rowKey, r]));
      const next = [
        ...mapped.map((server) => {
          const local = localByKey.get(server.rowKey);
          if (!local || local.isNew) return server;
          // 화면 값이 서버와 같으면 같은 객체를 둔다
          if (
            local.itmGrpCd === server.itmGrpCd &&
            rowSig(local) === rowSig(server)
          ) {
            return local;
          }
          // 저장을 기다리는 수정(자동 저장 중 · 저장 실패)은 화면 값을 지킨다 — 다른 행의
          // 자동 저장 뒤 재조회가 그 수정을 서버 값으로 덮지 않게
          const original = before.get(server.rowKey);
          return original !== undefined && rowSig(local) !== original
            ? local
            : server;
        }),
        // 저장 전 새 행은 목록 맨 아래에 둔다 — 추가할 때 붙인 자리 그대로
        // (10-07 재테스트 Q5: "추가 시 새 행은 맨 아래")
        ...prev.filter((r) => r.isNew),
      ];
      // 달라진 행이 없으면 배열을 그대로 둔다 — 자동 저장 뒤 재조회는 화면과 같은 값을
      // 돌려주는데, 그때마다 표를 다시 읽으면 열어 둔 칸의 입력이 사라진다
      return next.length === prev.length && next.every((r, i) => r === prev[i])
        ? prev
        : next;
    });
  }, [data]);

  const clssOptions = useMemo(
    () => toCodeOptions(sysCodeQuery.data, { code: "clssCd", name: "clssDesc" }),
    [sysCodeQuery.data],
  );

  // 조회 셀에서 코드 → 코드명(그룹구분명) 표기용 (기존 Lookup displayExpr 동작 유지)
  const clssNameByCode = useMemo(
    () => new Map(clssOptions.map((o) => [o.value, o.label])),
    [clssOptions],
  );

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.itmGrpCd.toLowerCase().includes(q) ||
        r.itmGrpNm.toLowerCase().includes(q),
    );
  }, [rows, search]);

  /**
   * 선택 음영 이동 + 그 행까지 스크롤. `selectedRowKeys` prop 이나 렌더 직후의
   * selectRows 는 추가/저장 순간 그리드 내부 데이터에 아직 행이 없어 키가
   * 버려진다 — 훅이 행이 그려진 뒤(onContentReady) 적용한다.
   */
  const { focusRow, onContentReady: applyRowFocus } = useGridRowFocus(gridRef);

  // 편집을 닫으며 다시 그려진 행에 선택 색이 남으면 지운다 — 두 번 눌러 편집을 연 뒤
  // 다른 행을 누르면 선택 행이 둘로 보였다 (하산 2026-12-03)
  const handleContentReady = useCallback(
    (e: ContentReadyEvent<MajorRow, string>) => {
      applyRowFocus();
      clearStaleSelection(e.component);
    },
    [applyRowFocus],
  );

  // 들어오면 첫 대분류를 골라 중분류를 바로 보여 준다 (검수3 #69).
  // 이 그리드는 선택을 prop 으로 받지 않아 focusRow 로 음영도 옮긴다
  useAutoSelectFirstRow(filteredRows, Boolean(selectedMajorCode), (row) => {
    if (row.isNew) return;
    selectMajor(row.itmGrpCd, row.itmGrpClssCd);
    focusRow(row.rowKey);
  });

  const handleAdd = () => {
    const key = new Guid().toString();
    setRows((prev) => [
      ...prev,
      {
        rowKey: key,
        isNew: true,
        itmGrpCd: "",
        itmGrpNm: "",
        itmGrpClssCd: "",
        deltFlg: "N",
      },
    ]);
    setEditRowKey(key);
    // 선택 음영을 추가된 행으로 옮긴다 (2026-07-29 요청).
    // 저장 전에는 중분류의 부모가 될 수 없으므로 중분류 선택은 비운다.
    focusRow(key, { edit: true });
    selectMajor("", "");
  };

  const handleSave = async () => {
    if (isSaving) return;
    const grid = gridRef.current?.instance();
    // 여기서부터는 리본 저장이 모든 변경을 보낸다 — 열린 칸을 닫으며 생기는 자동 저장
    // 요청은 건너뛰고, 이미 보내고 있던 자동 저장은 끝나길 기다려 같은 행을 두 번 보내지 않는다
    ribbonSaveRef.current = true;
    try {
      await grid?.saveEditData();
      await saveQueueRef.current;
      await saveAllChanges();
    } finally {
      ribbonSaveRef.current = false;
    }
  };

  const saveAllChanges = async () => {
    const grid = gridRef.current?.instance();
    const current = (grid?.getDataSource().items() as MajorRow[]) ?? rows;

    const newRows = current.filter((r) => r.isNew);
    const editedRows = current.filter(
      (r) => !r.isNew && originalRef.current.get(r.rowKey) !== rowSig(r),
    );

    if (newRows.length === 0 && editedRows.length === 0) return; // 변경 없음

    const missingField = [...newRows, ...editedRows]
      .map(findMissingField)
      .find((missing) => missing !== undefined);
    if (missingField) {
      setShowRequiredErrors(true);
      toast.warning(`[${missingField.caption}]을(를) 입력해주세요.`);
      focusRow(missingField.rowKey, { edit: missingField.field });
      return;
    }

    setIsSaving(true);
    try {
      for (const r of newRows) {
        await createMutation.mutateAsync(toPayload(r));
      }
      for (const r of editedRows) {
        await updateMutation.mutateAsync(toPayload(r));
      }
      editedRows.forEach((row) => {
        originalRef.current.set(row.rowKey, rowSig(row));
        originalRowsRef.current.set(row.rowKey, { ...row });
      });
      // 저장된 신규 대분류를 선택 상태로 남긴다 — 곧바로 중분류를 등록할 수
      // 있게. 서버에서 내려온 행의 rowKey 는 itmGrpCd 와 같다.
      const created = newRows[0];
      const createdCode = created?.itmGrpCd.trim() ?? "";
      if (createdCode) {
        // 재조회로 그 행이 그려진 뒤 선택 + 스크롤이 적용된다.
        focusRow(createdCode);
        selectMajor(createdCode, created.itmGrpClssCd);
      } else {
        // 수정만 했으면 고친 행(선택 중인 행 우선)을 재조회 뒤에도 보여 준다
        const selectedKey = grid?.getSelectedRowKeys()[0];
        const target =
          editedRows.find((r) => r.rowKey === selectedKey) ??
          editedRows[editedRows.length - 1];
        if (target) focusRow(target.rowKey);
      }
      setRows((prev) => prev.filter((r) => !r.isNew));
      setEditRowKey(null);
      setShowRequiredErrors(false);
      setSaved(true);
    } catch (error) {
      // 자동 저장이 실패해 남은 수정을 리본으로 다시 보낼 때도 이유를 알린다
      toast.error(extractApiErrorMessage(error, "저장에 실패했습니다."));
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * 자동 저장 — 저장된 행은 고친 칸을 벗어나는 순간(다른 곳 클릭 · Enter · Tab) 바로
   * 보낸다 (하산 2026-11-18 수정사항 8쪽 "수정항목 수정시에 바로바로 수정되어야함").
   * 새 행은 리본 `저장` 으로만 등록한다 — 코드는 저장 뒤 고칠 수 없고 삭제 API 도 없어,
   * 치다 만 코드가 그대로 등록되면 되돌릴 수 없다
   */
  const autoSaveRow = (row: MajorRow) => {
    if (row.isNew) return;
    const sig = rowSig(row);
    if (originalRef.current.get(row.rowKey) === sig) return;
    const missing = findMissingField(row);
    if (missing) {
      // 빈 필수 칸은 보내지 않는다. 수정은 화면에 남아 리본 `저장` 이 켜져 있다
      setShowRequiredErrors(true);
      toast.warning(`[${missing.caption}]을(를) 입력해주세요.`);
      return;
    }
    saveQueueRef.current = saveQueueRef.current.then(async () => {
      try {
        await updateMutation.mutateAsync(toPayload(row));
      } catch (error) {
        // 수정은 화면에 남는다 — 고쳐서 다시 벗어나거나 리본 `저장` 으로 다시 보낸다
        toast.error(extractApiErrorMessage(error, "저장에 실패했습니다."));
        return;
      }
      originalRef.current.set(row.rowKey, sig);
      originalRowsRef.current.set(row.rowKey, { ...row });
      bumpSavedVersion();
      // 수정 표시(노란 칸)를 지운다. 그 행의 다른 칸을 고치는 중이면 건드리지 않는다 —
      // 그 칸을 벗어날 때 다시 그려진다
      const grid = gridRef.current?.instance();
      if (grid && grid.option("editing.editRowKey") !== row.rowKey) {
        const rowIndex = grid.getRowIndexByKey(row.rowKey);
        if (rowIndex >= 0) grid.repaintRows([rowIndex]);
      }
      toast.success("저장되었습니다.");
    });
  };
  const autoSaveLatest = useEffectEvent(autoSaveRow);
  // 바뀐 값이 상태에 들어간 뒤에 보낸다 — 칸을 닫으면서 사용여부를 누르는 것처럼 두 변경이
  // 한 번에 들어와도 합쳐진 행을 한 번만 보낸다
  useEffect(() => {
    if (autoSaveKeysRef.current.size === 0) return;
    const keys = [...autoSaveKeysRef.current];
    autoSaveKeysRef.current.clear();
    if (ribbonSaveRef.current) return;
    keys.forEach((key) => {
      const row = rows.find((r) => r.rowKey === key);
      // 사본을 보낸다 — 그리드가 그 행 객체를 계속 고치므로, 차례를 기다리는 동안 바뀌지 않게
      if (row) autoSaveLatest({ ...row });
    });
  }, [rows, rowsVersion]);

  const handleToggle = (rowKey: string, inUse: boolean) => {
    autoSaveKeysRef.current.add(rowKey);
    setRows((prev) =>
      prev.map((el) =>
        el.rowKey === rowKey ? { ...el, deltFlg: toDeltFlg(inUse) } : el,
      ),
    );
  };

  const isDirty = useMemo(
    () =>
      rows.some((row) => {
        if (row.isNew) return true;
        const original = originalRef.current.get(row.rowKey);
        return original !== undefined && original !== rowSig(row);
      }),
    // rowsVersion — 그리드가 행 객체를 제자리에서 고친 것을,
    // savedVersion — 자동 저장이 기준값(ref)을 바꾼 것을 다시 계산하게 한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, rowsVersion, savedVersion],
  );

  // 렌더마다 새 함수를 주지 않는다 (markUnusedRow 와 같은 이유)
  const handleCellPrepared = useCallback(
    (e: CellPreparedEvent<MajorRow, string>) => {
      if (e.rowType !== "data" || !e.data || !e.column.dataField) return;
      const field = e.column.dataField as keyof MajorRow;
      const row = e.data;
      const currentValue = String(row[field] ?? "");
      const originalRow = originalRowsRef.current.get(row.rowKey);
      // 사용여부는 뜻으로 견준다 — 서버는 `사용` · `미사용` 으로 주고 화면은 `N` · `Y` 로 적는다.
      // 글자로 견주면 자동 저장이 끝난 행(화면 값이 남는다)에 수정 표시가 다시 붙었다
      const sameAsOriginal = (original: MajorRow) =>
        field === "deltFlg"
          ? isRowInUse(row.deltFlg) === isRowInUse(original.deltFlg)
          : currentValue === String(original[field] ?? "");
      const isEdited = row.isNew
        ? currentValue.trim() !== ""
        : originalRow !== undefined && !sameAsOriginal(originalRow);
      const hasRequiredError =
        showRequiredErrors &&
        MAJOR_REQUIRED_FIELDS.has(field) &&
        currentValue.trim() === "";
      e.cellElement.classList.toggle("cell-state--edited", isEdited);
      e.cellElement.classList.toggle(
        "cell-state--required-error",
        hasRequiredError,
      );
    },
    [showRequiredErrors],
  );
  useUnsavedChangesRegistration(isDirty);

  // VER.3: 추가/저장을 공통 리본으로 이전 — 핸들러는 이 패널에 유지하고
  // 스토어 버스로 올린다. 매 렌더마다 최신 핸들러/상태를 반영한다.
  useEffect(() => {
    setMasterRibbon({
      add: handleAdd,
      save: () => void handleSave(),
      isSaving,
      isDirty,
      canAdd: true,
    });
  });
  useEffect(() => () => setMasterRibbon(null), [setMasterRibbon]);

  return (
    <div className="product-group-management major-category panel">
      {/* VER.3 [1004] 시안 표기 — 띄어쓰기 없이 `대분류코드` (2026-10-13 결정) */}
      <PanelHeader
        title="대분류코드"
        count={filteredRows.length}
      />
      <div className="major__table-scroll">
        <DataGrid<MajorRow, string>
          className="major__table"
          ref={gridRef}
          dataSource={filteredRows}
          keyExpr="rowKey"
          showBorders
          allowColumnResizing
          showRowLines
          showColumnLines
          height="100%"
          onContentReady={handleContentReady}
          onRowClick={(e) => {
            if (e.data?.isNew) {
              selectMajor("", "");
              return;
            }
            selectMajor(e.data.itmGrpCd, e.data.itmGrpClssCd);
          }}
          onRowPrepared={markUnusedRow}
          onRowUpdated={(e) => {
            // 칸을 벗어나 값이 행에 들어왔다 — 저장된 행이면 자동 저장을 건다
            autoSaveKeysRef.current.add(e.key);
            bumpRowsVersion();
          }}
          onCellPrepared={handleCellPrepared}
        >
          <Selection mode="single" />
          <Editing
            mode="cell"
            startEditAction="dblClick"
            allowAdding={false}
            allowDeleting={false}
            allowUpdating
            confirmDelete={false}
            useIcons={false}
            editRowKey={editRowKey}
            onEditRowKeyChange={setEditRowKey}
          />
          {/* 폭은 비율로 준다 — 코드 169 · 그룹구분 169 · 사용여부 80 이 고정이면 패널을 좁힐 때
              이 세 칸은 그대로이고 설명 칸만 줄어 0 까지 사라졌다 (하산 2026-11-18 수정사항
              8쪽: 모든 칸이 함께 변해야 한다). 1920 기본 배치(목록 910)에서
              173 · 482 · 155 · 100 으로 같은 틀인 [1004] 시안(4790:40210)과 비슷하다.
              `minWidth` 는 함께 쓰지 않는다 ([1000] 공지사항과 같은 이유) */}
          <Column
            dataField="itmGrpCd"
            caption="대분류코드"
            width="19%"
            alignment="center"
            headerCellRender={({ column }) => (
              <div className="header-custom-title">
                <span>{column.caption}</span>
                <span className="required-badge">*</span>
              </div>
            )}
            editCellRender={(cell) => {
              const row = cell.data as MajorRow;
              // 기존 행: 읽기전용 텍스트, 신규 행만 입력
              if (!row?.isNew) return <span>{cell.value ?? ""}</span>;
              return (
                <input
                  autoFocus
                  defaultValue={cell.value ?? ""}
                  onChange={(e) => cell.setValue?.(e.target.value)}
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
            dataField="itmGrpNm"
            caption="설명"
            alignment="center"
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
            dataField="itmGrpClssCd"
            caption="그룹구분"
            width="17%"
            alignment="center"
            headerCellRender={({ column }) => (
              <div className="header-custom-title">
                <span>{column.caption}</span>
                <span className="required-badge">*</span>
              </div>
            )}
            // 조회 셀: 코드명(그룹구분명) 표기 — 기존 Lookup displayExpr 동작 유지
            cellRender={({ value }) => {
              const code = String(value ?? "");
              return <span>{clssNameByCode.get(code) ?? code}</span>;
            }}
            // A안 편집: 코드/코드명 헤더 드롭다운 (셀에는 코드 저장)
            editCellRender={(cell) => (
              <CodeSelectBox
                data={clssOptions}
                value={String(cell.value ?? "")}
                onChange={(v) => {
                  cell.setValue(v);
                  // 값을 고르면 편집을 닫는다 — 닫지 않으면 셀 편집기가
                  // 다시 그려지면서 autoOpen 이 목록을 또 펼친다.
                  cell.component.closeEditCell();
                }}
                autoOpen
                loading={sysCodeQuery.isLoading}
              />
            )}
          />
          <Column
            dataField="deltFlg"
            caption="사용여부"
            // 스위치(48) + 안쪽 여백에 64 가 필요하다 — 11% 면 1280 화면에서도 들어간다
            width="11%"
            alignment="center"
            allowEditing={false}
            headerCellRender={({ column }) => (
              <div className="header-custom-title">
                <span>{column.caption}</span>
              </div>
            )}
            cellRender={({ data }) => (
              <SwitchButton
                value={isRowInUse(data.deltFlg)}
                onChange={(val) => handleToggle(data.rowKey, val)}
                switchedOnText="사용"
                switchedOffText="미사용"
              />
            )}
          />
        </DataGrid>
      </div>

      {saved && (
        <ConfirmPopup
          isOpen
          text="저장되었습니다."
          btnCount="single"
          okText="확인"
          onCancel={() => setSaved(false)}
          onConfirm={() => setSaved(false)}
        />
      )}
    </div>
  );
};
