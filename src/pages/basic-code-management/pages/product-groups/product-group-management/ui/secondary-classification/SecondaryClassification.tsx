import {
  ConfirmPopup,
  isRowInUse,
  PanelHeader,
  SwitchButton,
} from "@/shared";
import "./styles.scss";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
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
import { Guid } from "devextreme/common";
import { toast } from "sonner";
import { extractApiErrorMessage } from "@/shared/lib";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import {
  clearStaleSelection,
  useGridRowFocus,
} from "@/shared/hooks/useGridRowFocus";
import { useProductGroupManagementStore } from "../../model/store";
import {
  useItemGroupMiddleQuery,
  useCreateItemGroupMutation,
  useUpdateItemGroupMutation,
} from "../../api/queries";

const toDeltFlg = (inUse: boolean) => (inUse ? "N" : "Y");

type MiddleRow = {
  rowKey: string;
  isNew?: boolean;
  itmGrpCd: string;
  itmGrpNm: string;
  deltFlg: string;
  /**
   * 이 행의 부모 대분류(코드 · 그룹구분). 행이 직접 들고 다닌다 — 칸을 고치고 곧바로 다른
   * 대분류를 누르면 자동 저장이 나갈 때는 이미 선택이 바뀌어 있어, 선택된 대분류로 보내면
   * 다른 대분류의 같은 코드 행을 고치게 된다
   */
  prntItmGrpCd: string;
  itmGrpClssCd: string;
};

const MIDDLE_REQUIRED_FIELDS = new Map<keyof MiddleRow, string>([
  ["itmGrpCd", "중분류코드"],
  ["itmGrpNm", "코드설명"],
]);

const rowSig = (r: MiddleRow) =>
  JSON.stringify({
    itmGrpNm: r.itmGrpNm ?? "",
    deltFlg: toDeltFlg(isRowInUse(r.deltFlg)),
  });

/** 저장 요청 본문 — 부모는 행이 들고 있는 대분류 */
const toPayload = (r: MiddleRow) => ({
  itmGrpCd: r.itmGrpCd,
  itmGrpNm: r.itmGrpNm,
  itmGrpClssCd: r.itmGrpClssCd,
  prntItmGrpCd: r.prntItmGrpCd,
  deltFlg: toDeltFlg(isRowInUse(r.deltFlg)),
});

/** 비어 있는 첫 필수 칸 */
const findMissingField = (row: MiddleRow) =>
  Array.from(MIDDLE_REQUIRED_FIELDS.entries())
    .map(([field, caption]) => ({ rowKey: row.rowKey, field, caption }))
    .find(({ field }) => String(row[field] ?? "").trim() === "");

const parentKeyOf = (r: Pick<MiddleRow, "itmGrpClssCd" | "prntItmGrpCd">) =>
  `${r.itmGrpClssCd}|${r.prntItmGrpCd}`;

/**
 * 미사용 행을 흐리게. 바뀌지 않는 함수로 둔다 — 렌더마다 새 함수를 주면 DevExtreme 가
 * 표를 통째로 다시 그려, 자동 저장이 끝나는 순간 열어 둔 다른 칸의 커서가 사라진다
 */
const markUnusedRow = (e: RowPreparedEvent<MiddleRow, string>) => {
  if (e.rowType !== "data") return;
  // toggle — add 만 하면 사용으로 되돌린 행에 흐린 색이 남는다
  e.rowElement?.classList.toggle("row-disabled", !isRowInUse(e.data?.deltFlg));
};

export const ProductSecondaryClassification = () => {
  const selectedMajorCode = useProductGroupManagementStore(
    (s) => s.selectedMajorCode,
  );
  const selectedMajorClss = useProductGroupManagementStore(
    (s) => s.selectedMajorClss,
  );
  const setDetailRibbon = useProductGroupManagementStore(
    (s) => s.setDetailRibbon,
  );

  const { data } = useItemGroupMiddleQuery(
    selectedMajorCode || null,
    selectedMajorClss,
  );
  const createMutation = useCreateItemGroupMutation();
  const updateMutation = useUpdateItemGroupMutation();

  const gridRef = useRef<DataGridRef>(null);
  const [rows, setRows] = useState<MiddleRow[]>([]);
  const [editRowKey, setEditRowKey] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showRequiredErrors, setShowRequiredErrors] = useState(false);
  /** 저장이 막힌 이유 — 서버가 거절한 행의 코드와 함께 팝업으로 보여 준다 */
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  /** 안내 팝업을 닫은 뒤 코드 칸을 열어 줄 행 (서버가 거절한 새 행) */
  const focusAfterNoticeRef = useRef<string | null>(null);
  const originalRef = useRef<Map<string, string>>(new Map());
  const originalRowsRef = useRef<Map<string, MiddleRow>>(new Map());
  /** 자동 저장이 끝나면 올린다 — 기준값(ref)이 바뀐 것을 dirty 계산에 알린다 */
  const [savedVersion, bumpSavedVersion] = useReducer((n: number) => n + 1, 0);
  /**
   * 값이 바뀌어 자동 저장을 기다리는 저장된 행 — 상태에 반영된 뒤(effect) 보낸다.
   * 값은 그 순간의 행(칸을 벗어날 때 그리드가 준 것). 대분류를 바꿔 목록이 먼저 바뀐
   * 경우에만 이것을 보낸다
   */
  const autoSaveRef = useRef(new Map<string, MiddleRow | null>());
  /** 자동 저장은 하나씩 차례로 보낸다 */
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  /** 리본 `저장` 이 도는 동안에는 그쪽이 모든 변경을 보낸다 */
  const ribbonSaveRef = useRef(false);
  /** `rows` 가 어느 대분류의 중분류인지 — 같은 대분류를 다시 조회한 것이면 새 행을 남긴다 */
  const majorKey = `${selectedMajorClss}|${selectedMajorCode}`;
  const rowsMajorRef = useRef(majorKey);

  useEffect(() => {
    const sameMajor = rowsMajorRef.current === majorKey;
    rowsMajorRef.current = majorKey;
    const mapped: MiddleRow[] = (data ?? []).map((d, i) => ({
      rowKey: `${d.itmGrpCd ?? d.n2ndItmGrpCd ?? i}`,
      itmGrpCd: d.itmGrpCd ?? d.n2ndItmGrpCd ?? "",
      itmGrpNm: d.itmGrpNm ?? d.n2ndItmGrpNm ?? "",
      deltFlg: d.deltFlg ?? "N",
      prntItmGrpCd: selectedMajorCode,
      itmGrpClssCd: selectedMajorClss,
    }));
    const before = originalRef.current;
    const map = new Map<string, string>();
    mapped.forEach((r) => map.set(r.rowKey, rowSig(r)));
    originalRef.current = map;
    originalRowsRef.current = new Map(
      mapped.map((row) => [row.rowKey, { ...row }]),
    );
    if (!sameMajor) {
      // 다른 대분류로 옮기면 예전처럼 비운다
      setRows(mapped);
      setEditRowKey(null);
      return;
    }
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
        // 저장 안 한 새 행은 남긴다. 새 행 여러 줄을 저장하면 한 줄이 들어갈 때마다 목록을
        // 다시 조회하는데, 예전에는 그때 새 행을 모두 지웠다 — 서버가 한 줄을 거절하면(중복
        // 코드 등) 그 줄과 아직 보내지 않은 줄이 화면에서 사라져, 5~6줄을 넣었는데 4줄만
        // 저장된 것처럼 보였다 (하산 2026-11-18 수정사항 7쪽)
        ...prev.filter((row) => row.isNew),
      ];
      // 달라진 행이 없으면 배열을 그대로 둔다 — 자동 저장 뒤 재조회는 화면과 같은 값을
      // 돌려주는데, 그때마다 표를 다시 읽으면 열어 둔 칸의 입력이 사라진다
      return next.length === prev.length && next.every((r, i) => r === prev[i])
        ? prev
        : next;
    });
    // 부모(selectedMajor*)는 majorKey 에 들어 있다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, majorKey]);

  /**
   * 추가/저장 직후 그 행에 선택 음영을 옮기고 그 행까지 스크롤한다. 그 순간에는
   * 그리드 내부 데이터에 아직 행이 없어 키가 버려지므로 훅이 onContentReady
   * 에서 적용한다. 저장 뒤 재조회 행의 rowKey 는 코드(itmGrpCd)와 같다.
   */
  const { focusRow, onContentReady: applyRowFocus } = useGridRowFocus(gridRef);

  // 편집을 닫으며 다시 그려진 행에 선택 색이 남으면 지운다 — 대분류와 같다 (하산 2026-12-03)
  const handleContentReady = useCallback(
    (e: ContentReadyEvent<MiddleRow, string>) => {
      applyRowFocus();
      clearStaleSelection(e.component);
    },
    [applyRowFocus],
  );

  const handleAdd = () => {
    if (!selectedMajorCode) return;
    const key = new Guid().toString();
    setRows((prev) => [
      ...prev,
      {
        rowKey: key,
        isNew: true,
        itmGrpCd: "",
        itmGrpNm: "",
        deltFlg: "N",
        prntItmGrpCd: selectedMajorCode,
        itmGrpClssCd: selectedMajorClss,
      },
    ]);
    setEditRowKey(key);
    focusRow(key, { edit: true });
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
    const current = (grid?.getDataSource().items() as MiddleRow[]) ?? rows;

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
    /** 지금 보내고 있는 행 — 서버가 거절하면 어느 행인지 알려 준다 */
    let sending: MiddleRow | null = null;
    try {
      for (const r of newRows) {
        sending = r;
        await createMutation.mutateAsync(toPayload(r));
        // 들어간 줄은 바로 새 행에서 뺀다 — 재조회로 저장된 행이 내려오므로 남겨 두면
        // 겹쳐 보이고, 다음 저장 때 다시 보내 중복 코드로 막힌다
        const createdKey = r.rowKey;
        setRows((prev) => prev.filter((row) => row.rowKey !== createdKey));
      }
      for (const r of editedRows) {
        sending = r;
        await updateMutation.mutateAsync(toPayload(r));
      }
      // 저장 뒤에도 같은 행에 포커스가 남아야 한다 — 재조회로 rowKey 가
      // 바뀌므로 코드로 기억해 둔다
      const savedCode = (newRows[0] ?? editedRows[0])?.itmGrpCd ?? null;
      if (savedCode) focusRow(savedCode.trim());

      editedRows.forEach((row) => {
        originalRef.current.set(row.rowKey, rowSig(row));
        originalRowsRef.current.set(row.rowKey, { ...row });
      });
      setRows((prev) => prev.filter((r) => !r.isNew));
      setEditRowKey(null);
      setShowRequiredErrors(false);
      setSaved(true);
    } catch (error) {
      // 여기에는 catch 가 없어서 서버가 거절해도 아무 말 없이 지나갔다. 앞의 줄은 저장됐고,
      // 거절된 줄과 그 뒤의 줄은 고쳐서 다시 저장할 수 있게 화면에 남는다
      const failed = sending as MiddleRow | null;
      const reason = extractApiErrorMessage(error, "저장에 실패했습니다.");
      const code = failed?.itmGrpCd.trim();
      if (failed?.isNew) focusAfterNoticeRef.current = failed.rowKey;
      setNoticeMessage(code ? `${reason} [${code}]` : reason);
    } finally {
      setIsSaving(false);
    }
  };

  /** 안내 팝업이 닫히면 서버가 거절한 새 행의 코드 칸을 열어 준다 */
  useEffect(() => {
    if (noticeMessage) return;
    const rowKey = focusAfterNoticeRef.current;
    if (!rowKey) return;
    focusAfterNoticeRef.current = null;
    focusRow(rowKey, { edit: "itmGrpCd" });
  }, [noticeMessage, focusRow]);

  /**
   * 자동 저장 — 저장된 행은 고친 칸을 벗어나는 순간(다른 곳 클릭 · Enter · Tab) 바로
   * 보낸다 (대분류 #719 와 같다). 새 행은 리본 `저장` 으로만 등록한다 — 코드는 저장 뒤
   * 고칠 수 없고 삭제 API 도 없어, 치다 만 코드가 그대로 등록되면 되돌릴 수 없다
   */
  const autoSaveRow = (row: MiddleRow) => {
    if (row.isNew) return;
    /** 지금 화면의 목록에 있는 행인지 — 대분류를 바꾼 뒤에 나가는 저장은 아니다 */
    const onScreen = () => rowsMajorRef.current === parentKeyOf(row);
    const sig = rowSig(row);
    if (onScreen() && originalRef.current.get(row.rowKey) === sig) return;
    const missing = findMissingField(row);
    if (missing) {
      // 빈 필수 칸은 보내지 않는다. 수정은 화면에 남아 리본 `저장` 이 켜져 있다
      if (onScreen()) setShowRequiredErrors(true);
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
      toast.success("저장되었습니다.");
      if (!onScreen()) return;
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
    });
  };
  const autoSaveLatest = useEffectEvent(autoSaveRow);
  // 바뀐 값이 상태에 들어간 뒤에 보낸다 — 칸을 닫으면서 사용여부를 누르는 것처럼 두 변경이
  // 한 번에 들어와도 합쳐진 행을 한 번만 보낸다
  useEffect(() => {
    if (autoSaveRef.current.size === 0) return;
    const pending = [...autoSaveRef.current];
    autoSaveRef.current.clear();
    if (ribbonSaveRef.current) return;
    pending.forEach(([key, snapshot]) => {
      // 화면의 행이 우선. 대분류를 바꿔 목록이 이미 다른 대분류 것이면(같은 코드의 다른
      // 행일 수 있다) 칸을 벗어날 때 받아 둔 행을 그 부모로 보낸다
      const row =
        rows.find(
          (r) =>
            r.rowKey === key &&
            (snapshot === null || parentKeyOf(r) === parentKeyOf(snapshot)),
        ) ?? snapshot;
      if (row) autoSaveLatest(row);
    });
  }, [rows]);

  const handleToggle = (rowKey: string, inUse: boolean) => {
    autoSaveRef.current.set(rowKey, autoSaveRef.current.get(rowKey) ?? null);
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
    // savedVersion — 자동 저장이 기준값(ref)을 바꾼 것을 다시 계산하게 한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, savedVersion],
  );

  // 렌더마다 새 함수를 주지 않는다 (markUnusedRow 와 같은 이유)
  const handleCellPrepared = useCallback(
    (e: CellPreparedEvent<MiddleRow, string>) => {
      if (e.rowType !== "data" || !e.data || !e.column.dataField) return;
      const field = e.column.dataField as keyof MiddleRow;
      const row = e.data;
      const currentValue = String(row[field] ?? "");
      const originalRow = originalRowsRef.current.get(row.rowKey);
      // 사용여부는 뜻으로 견준다 — 서버는 `사용` · `미사용` 으로 주고 화면은 `N` · `Y` 로
      // 적는다 (대분류 #720 과 같다)
      const sameAsOriginal = (original: MiddleRow) =>
        field === "deltFlg"
          ? isRowInUse(row.deltFlg) === isRowInUse(original.deltFlg)
          : currentValue === String(original[field] ?? "");
      const isEdited = row.isNew
        ? currentValue.trim() !== ""
        : originalRow !== undefined && !sameAsOriginal(originalRow);
      const hasRequiredError =
        showRequiredErrors &&
        MIDDLE_REQUIRED_FIELDS.has(field) &&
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

  // VER.3: 행추가(Detail 추가)/저장을 공통 리본으로 이전 — 대분류 선택 시에만 추가 가능.
  useEffect(() => {
    setDetailRibbon({
      add: handleAdd,
      save: () => void handleSave(),
      isSaving,
      isDirty,
      canAdd: !!selectedMajorCode,
    });
  });
  useEffect(() => () => setDetailRibbon(null), [setDetailRibbon]);

  return (
    <div className="product-group-management secondary-classification panel">
      <PanelHeader
        title="중분류코드"
        count={rows.length}
      />
      <div className="secondary-classification__table-scroll">
        <DataGrid<MiddleRow, string>
          className="secondary-classification__table"
          ref={gridRef}
          dataSource={rows}
          keyExpr="rowKey"
          showBorders
          allowColumnResizing
          showRowLines
          showColumnLines
          height="100%"
          onContentReady={handleContentReady}
          onRowPrepared={markUnusedRow}
          onRowUpdated={(e) => {
            // 칸을 벗어나 값이 행에 들어왔다 — 저장된 행이면 자동 저장을 건다.
            // 항상 새 배열을 넣어 아래 effect 가 돌게 한다 (대분류를 이미 바꿨어도)
            autoSaveRef.current.set(e.key, { ...e.data });
            setRows((prev) =>
              prev.map((row) =>
                row.rowKey === e.key && parentKeyOf(row) === parentKeyOf(e.data)
                  ? { ...row, ...e.data }
                  : row,
              ),
            );
          }}
          onCellPrepared={handleCellPrepared}
        >
          {/* 선언이 없으면 DevExtreme 기본이 mode:"none" 이라 selectRows 를
              불러도 아무 행도 잡히지 않는다 */}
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
          <Column
            dataField="itmGrpCd"
            caption="중분류코드"
            // [1004] 시안 중분류 표: 코드 200 · 설명(남은 폭) · 사용여부 80.
            // 폭은 그 비율대로 %로 준다 — 고정 폭이면 패널을 좁힐 때 설명 칸만 줄었다
            // (하산 2026-11-18 수정사항 8쪽). 1920 기본 배치(목록 910)에서 200 · 610 · 100
            width="22%"
            alignment="center"
            headerCellRender={({ column }) => (
              <div className="header-custom-title">
                <span>{column.caption}</span>
                <span className="required-badge">*</span>
              </div>
            )}
            editCellRender={(cell) => {
              const row = cell.data as MiddleRow;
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
            // 구버전 시안(3347:25983) 열 이름 `코드 설명` — VER.3 표기로 띄어쓰기 없이
            caption="코드설명"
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
            dataField="deltFlg"
            caption="사용여부"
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

      {noticeMessage && (
        <ConfirmPopup
          isOpen
          btnCount="single"
          text={noticeMessage}
          okText="확인"
          onConfirm={() => setNoticeMessage(null)}
          onCancel={() => setNoticeMessage(null)}
        />
      )}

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
