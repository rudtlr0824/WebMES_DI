import { ConfirmPopup, isRowInUse, PanelHeader, SwitchButton } from "@/shared";
import { extractApiErrorMessage } from "@/shared/lib";
import "./styles.scss";
import { useSystemClassificationRibbon } from "../../model/store";
import { useRef, useState, useEffect, useCallback, useMemo } from "react";
import {
  DataGrid,
  Column,
  Editing,
  type DataGridRef,
  Paging,
  Scrolling,
  SearchPanel,
  Selection,
} from "devextreme-react/data-grid";
import type { DetailCodeRow } from "./model/types";
import { Guid } from "devextreme/common";
import {
  useCreateSysCodeDetail,
  useSysCodeDetail,
  useUpdateSysCodeDetail,
} from "@/entities/sys-code";
import type {
  SysCodeDetailItem,
  SysCodeDetailPayload,
} from "@/entities/sys-code";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";

const CategoryCodeEditCell = ({
  value,
  setValue,
  onBlur,
}: {
  value: string;
  setValue: (v: string) => void;
  onBlur: () => void;
}) => {
  const [local, setLocal] = useState(() => value ?? "");

  const handleBlur = () => {
    setValue(local);
    onBlur();
  };

  return (
    <input
      type="text"
      className="secondary-classification__category-code-input"
      value={local}
      onChange={(e) => setLocal(e.target.value)}
      onBlur={handleBlur}
      autoFocus
    />
  );
};

const renderTextCell = (value: unknown) => (
  <span className="secondary-classification__cell-text" translate="no">
    {value == null ? "" : String(value)}
  </span>
);

const getTodayString = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const formatDateValue = (value: unknown): string => {
  if (value == null) return "";
  if (value instanceof Date) {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
  }
  const s = String(value);
  return s.length >= 10 ? s.slice(0, 10) : s;
};

const DEFAULT_END_DATE = "2999-12-31";

const normalizeDeltFlg = (value: string | null | undefined): "N" | "Y" => {
  const normalized = (value ?? "").trim().toUpperCase();
  if (normalized === "Y" || value === "미사용") return "Y";
  return "N";
};

const normalizeDetailPayload = (row: DetailCodeRow): SysCodeDetailPayload => ({
  clssTpCd: row.clssTpCd.trim(),
  clssCd: row.clssCd.trim(),
  clssDesc: row.clssDesc.trim(),
  useStDt: formatDateValue(row.useStDt),
  useEndDt: formatDateValue(row.useEndDt),
  clssOrdSeq: Number(row.clssOrdSeq) || 0,
  deltFlg: normalizeDeltFlg(row.deltFlg),
});

const detailPayloadKey = (payload: SysCodeDetailPayload) =>
  JSON.stringify({
    clssTpCd: payload.clssTpCd,
    clssCd: payload.clssCd,
    clssDesc: payload.clssDesc,
    useStDt: payload.useStDt,
    useEndDt: payload.useEndDt,
    clssOrdSeq: payload.clssOrdSeq,
    deltFlg: payload.deltFlg,
  });

/**
 * 같은 대분류 안에서 이미 쓰인 중분류 코드인지 — 저장 전에 화면에서 먼저 잡는다
 * (김연식 2026-09-16: 서버도 중복 안내 메시지를 내려 준다).
 */
const findDuplicateDetailRow = (
  rowsToCreate: DetailCodeRow[],
  existingCodes: Set<string>,
): DetailCodeRow | null => {
  const seen = new Set<string>();
  for (const row of rowsToCreate) {
    const code = row.clssCd.trim().toUpperCase();
    if (!code) continue;
    if (existingCodes.has(code) || seen.has(code)) return row;
    seen.add(code);
  }
  return null;
};

/** 이 행의 코드가 이미 쓰이고 있는지 — 이 대분류에 등록된 코드 또는 다른 신규 행 */
const isTakenDetailCode = (
  row: DetailCodeRow,
  allRows: DetailCodeRow[],
  existingCodes: Set<string>,
): boolean => {
  const code = row.clssCd.trim().toUpperCase();
  if (!code) return false;
  if (existingCodes.has(code)) return true;
  return allRows.some(
    (other) =>
      other.isNew &&
      other.id !== row.id &&
      other.clssCd.trim().toUpperCase() === code,
  );
};

const isValidDetailPayload = (payload: SysCodeDetailPayload) =>
  Boolean(
    payload.clssTpCd &&
    payload.clssCd &&
    payload.clssDesc &&
    payload.useStDt &&
    payload.useEndDt &&
    payload.deltFlg,
  );

const DETAIL_PAYLOAD_FIELDS = new Set<keyof SysCodeDetailPayload>([
  "clssTpCd",
  "clssCd",
  "clssDesc",
  "useStDt",
  "useEndDt",
  "clssOrdSeq",
  "deltFlg",
]);
const DETAIL_REQUIRED_FIELD_KEYS = new Set<keyof SysCodeDetailPayload>([
  "clssCd",
  "clssDesc",
  "useStDt",
  "useEndDt",
]);

const isDetailPayloadField = (
  value: string,
): value is keyof SysCodeDetailPayload =>
  DETAIL_PAYLOAD_FIELDS.has(value as keyof SysCodeDetailPayload);

const mergeRowsWithState = (
  gridRows: DetailCodeRow[],
  stateRows: DetailCodeRow[],
): DetailCodeRow[] => {
  const stateById = new Map(stateRows.map((row) => [row.id, row]));
  return gridRows.map((row) => {
    const stateRow = stateById.get(row.id);
    return stateRow ? { ...row, deltFlg: stateRow.deltFlg } : row;
  });
};

function detailItemToRow(
  item: SysCodeDetailItem,
  parentCd: string,
  index: number,
): DetailCodeRow {
  const cd = item.clssCd ?? "";
  return {
    id: `${parentCd}::${cd}::${index}`,
    clssTpCd: parentCd,
    clssCd: cd,
    clssDesc: item.clssDesc ?? "",
    useStDt: formatDateValue(item.useStDt),
    useEndDt: formatDateValue(item.useEndDt) || DEFAULT_END_DATE,
    clssOrdSeq: item.clssOrdSeq ?? index,
    deltFlg: normalizeDeltFlg(item.deltFlg),
    chnlCd: item.chnlCd,
  };
}

export type SecondaryClassificationProps = {
  clssTpCd: string | null;
};

// Stable reference so the effect below doesn't loop when data is undefined.
const EMPTY_DETAIL_LIST: SysCodeDetailItem[] = [];

export const SecondaryClassification = ({
  clssTpCd,
}: SecondaryClassificationProps) => {
  const { data, isLoading, isFetching } = useSysCodeDetail(clssTpCd);
  const detailList = data ?? EMPTY_DETAIL_LIST;
  const createMutation = useCreateSysCodeDetail();
  const updateMutation = useUpdateSysCodeDetail();
  const [rows, setRows] = useState<DetailCodeRow[]>([]);
  const [editRowKey, setEditRowKey] = useState<string | null>(null);
  const [showRequiredErrors, setShowRequiredErrors] = useState(false);
  // [1004] Review: 리스트 헤더 검색 아이콘으로 그리드 검색창을 토글한다
  const [searchVisible, setSearchVisible] = useState(false);
  const [pendingEditRowKey, setPendingEditRowKey] = useState<string | null>(
    null,
  );

  /** 저장이 막힌 이유 — 중복 코드 안내 등 */
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  /** 고른 행 — 저장 안 한 새 행이면 리본 `행삭제` 로 뺄 수 있다 */
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const gridRef = useRef<DataGridRef>(null);
  /** 이 대분류에 이미 등록된 중분류 코드 (대소문자 무시) */
  const existingDetailCodes = useMemo(
    () =>
      new Set(
        detailList
          .map((item) => (item.clssCd ?? "").trim().toUpperCase())
          .filter(Boolean),
      ),
    [detailList],
  );
  const originalPayloads = useMemo(() => {
    if (!clssTpCd?.trim()) return new Map<string, SysCodeDetailPayload>();
    const entries = detailList.map((item, index) => {
      const row = detailItemToRow(item, clssTpCd, index);
      return [row.id, normalizeDetailPayload(row)] as const;
    });
    return new Map(entries);
  }, [detailList, clssTpCd]);
  const originalRowKeys = useMemo(() => {
    const entries = Array.from(
      originalPayloads,
      ([id, payload]) => [id, detailPayloadKey(payload)] as const,
    );
    return new Map(entries);
  }, [originalPayloads]);

  // 저장 안 한 새 행은 같은 대분류에서 목록을 다시 받아올 때만 남긴다.
  // 다른 대분류로 옮기면 버린다 — 남겨 두면 새 목록에 붙어 보이는데
  // 저장은 원래 대분류(행의 clssTpCd)로 들어갔다.
  const rowsClssTpCdRef = useRef(clssTpCd);
  useEffect(() => {
    const sameClass = rowsClssTpCdRef.current === clssTpCd;
    rowsClssTpCdRef.current = clssTpCd;
    if (!clssTpCd?.trim()) {
      setRows([]);
      return;
    }
    setRows((prev) => {
      const mapped = detailList.map((item, i) =>
        detailItemToRow(item, clssTpCd, i),
      );
      const drafts = sameClass ? prev.filter((r) => r.isNew) : [];
      // 저장 전 새 행은 목록 맨 아래 — 10-07 재테스트 Q5 "추가 시 새 행은 맨 아래, 포커스도 그 행"
      return [...mapped, ...drafts];
    });
  }, [detailList, clssTpCd]);

  /**
   * 추가/저장 직후 선택 음영을 해당 행으로 옮긴다. 그 순간에는 그리드 내부
   * 데이터에 아직 그 행이 없어 selectedRowKeys 로는 옮겨지지 않으므로, 행이
   * 실제로 그려진 뒤(onContentReady) 그리드 API 로 적용한다. 저장 후에는
   * 재조회로 id 가 바뀔 수 있어 코드(clssCd)로도 찾는다.
   */
  const { focusRow, onContentReady: handleContentReady } =
    useGridRowFocus<DetailCodeRow>(gridRef);
  /**
   * 저장이 중복 코드로 막힌 신규 행의 id. 이 행의 분류코드 칸을 빨갛게
   * 표시한다 — 코드를 비어 있는 코드로 바꾸면 표시는 저절로 사라진다
   * (onCellPrepared 가 매번 다시 판정). 그리드 콜백이 최신 값을 읽도록 ref.
   */
  const duplicateRowIdRef = useRef<string | null>(null);
  /** 중복 안내 팝업을 닫은 뒤 이 행의 코드 칸을 열어 준다 */
  const focusAfterNoticeRef = useRef<string | null>(null);

  // 다른 대분류로 옮기면 중복 판정의 기준(등록된 코드 목록)이 바뀐다
  useEffect(() => {
    duplicateRowIdRef.current = null;
    focusAfterNoticeRef.current = null;
  }, [clssTpCd]);

  const handleAdd = () => {
    if (!clssTpCd?.trim()) return;
    // 저장하지 않은 새 행이 있어도 계속 더할 수 있다 — 예전에는 새 행을 한 줄만 둘 수 있어
    // (누르면 그 행으로 돌아갔다) 여러 건을 넣으려면 한 줄씩 저장해야 했다
    // (하산 2026-11-18 수정사항 5쪽)
    const key = new Guid().toString();
    setRows((prev) => {
      const newRow: DetailCodeRow = {
        id: key,
        clssTpCd,
        clssCd: "",
        clssDesc: "",
        useStDt: getTodayString(),
        useEndDt: DEFAULT_END_DATE,
        clssOrdSeq: prev.length,
        deltFlg: "N",
        isNew: true,
      };
      return [...prev, newRow];
    });
    setPendingEditRowKey(key);
    // 새 행은 맨 아래에 붙는다 — 그 행까지 내려가 선택하고 분류코드 칸을 연다
    // (10-07 Q4·Q5)
    focusRow(key, { edit: "clssCd" });
  };

  useEffect(() => {
    if (!pendingEditRowKey) return;
    if (!rows.some((row) => row.id === pendingEditRowKey)) return;

    gridRef.current?.instance().pageIndex(0);
    setEditRowKey(pendingEditRowKey);
    setPendingEditRowKey(null);
  }, [pendingEditRowKey, rows]);

  /**
   * 리본 `행삭제` — 실수로 추가한 빈 행을 뺀다. 중분류 삭제 API 가 없어 저장 안 한
   * 새 행만 지운다 (저장된 중분류는 `사용` 을 꺼서 쓰지 않게 한다)
   */
  const handleRemoveDraft = () => {
    const id = selectedId;
    if (!id || !rows.some((row) => row.id === id && row.isNew)) return;
    gridRef.current?.instance()?.cancelEditData();
    setRows((prev) => prev.filter((row) => row.id !== id));
    setEditRowKey(null);
    setSelectedId(null);
    setShowRequiredErrors(false);
    if (duplicateRowIdRef.current === id) duplicateRowIdRef.current = null;
  };

  const handleSaveEditData = async () => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    setShowRequiredErrors(true);
    await grid.saveEditData();
    const visibleRows = mergeRowsWithState(
      grid.getDataSource().items() as DetailCodeRow[],
      rows,
    );
    const rowsToCreate = visibleRows.filter((row) => row.isNew);
    const rowsToUpdate = visibleRows.filter((row) => {
      if (row.isNew) return false;
      const originalKey = originalRowKeys.get(row.id);
      if (!originalKey) return false;
      return originalKey !== detailPayloadKey(normalizeDetailPayload(row));
    });
    const payloadsToCreate = rowsToCreate.map(normalizeDetailPayload);
    const payloadsToUpdate = rowsToUpdate.map(normalizeDetailPayload);
    const rowsToSave = [...rowsToCreate, ...rowsToUpdate];
    const invalidIndex = [...payloadsToCreate, ...payloadsToUpdate].findIndex(
      (payload) => !isValidDetailPayload(payload),
    );
    if (invalidIndex >= 0) {
      // 빨갛게 표시된 칸 중 입력할 수 있는 첫 칸에 커서를 둔다
      const row = rowsToSave[invalidIndex];
      focusRow(row.id, {
        edit: String(row.clssCd ?? "").trim() ? "clssDesc" : "clssCd",
      });
      return;
    }

    const duplicateRow = findDuplicateDetailRow(
      rowsToCreate,
      existingDetailCodes,
    );
    if (duplicateRow) {
      // 입력한 다른 칸은 그대로 두고, 고쳐야 할 칸만 짚어 준다
      duplicateRowIdRef.current = duplicateRow.id;
      focusAfterNoticeRef.current = duplicateRow.id;
      const rowIndex = grid.getRowIndexByKey(duplicateRow.id);
      if (rowIndex >= 0) grid.repaintRows([rowIndex]);
      setNoticeMessage(
        `이미 등록된 코드입니다. [${duplicateRow.clssCd.trim()}]`,
      );
      return;
    }
    duplicateRowIdRef.current = null;

    // 저장 후 포커스를 잡을 행 — 재조회로 id 가 바뀌므로 코드로 기억한다
    const savedCode =
      payloadsToCreate[0]?.clssCd ?? payloadsToUpdate[0]?.clssCd ?? null;

    // 여기에는 try/catch 가 없어서 저장이 실패해도 아무 말 없이 지나갔다 —
    // 중복 코드도 그중 하나였다.
    try {
      for (let i = 0; i < payloadsToCreate.length; i += 1) {
        await createMutation.mutateAsync(payloadsToCreate[i]);
        // 들어간 줄은 바로 새 행에서 뺀다 — 새 행이 여러 줄이면 중간에 실패할 수 있는데,
        // 남겨 두면 재조회로 온 저장된 행과 겹쳐 보이고 다음 저장 때 중복 코드로 막힌다
        const createdId = rowsToCreate[i].id;
        setRows((prev) => prev.filter((row) => row.id !== createdId));
      }
      for (const payload of payloadsToUpdate) {
        await updateMutation.mutateAsync(payload);
      }
    } catch (error) {
      setNoticeMessage(extractApiErrorMessage(error, "저장에 실패했습니다."));
      return;
    }
    if (savedCode) focusRow((r: DetailCodeRow) => r.clssCd === savedCode);
    // Drop committed drafts so the refetch doesn't duplicate them and they
    // are not re-created on the next save.
    setRows((prev) => prev.filter((r) => !r.isNew));
    setEditRowKey(null);
    setShowRequiredErrors(false);
  };

  /**
   * 중복 안내 팝업이 닫히면 그 행을 선택하고 분류코드 칸을 편집 상태로 연다.
   * 팝업이 닫히며 포커스를 돌려놓는 일이 끝난 뒤에 열어야 편집이 바로 닫히지
   * 않으므로 한 틱 미룬다.
   */
  useEffect(() => {
    if (noticeMessage) return;
    const id = focusAfterNoticeRef.current;
    if (!id) return;
    focusAfterNoticeRef.current = null;
    const timer = window.setTimeout(() => {
      const grid = gridRef.current?.instance();
      if (!grid) return;
      const rowIndex = grid.getRowIndexByKey(id);
      if (rowIndex < 0) return;
      void grid.selectRows([id], false);
      grid.editCell(rowIndex, "clssCd");
    }, 0);
    return () => window.clearTimeout(timer);
  }, [noticeMessage]);

  const handleToggle = useCallback((id: number | string, inUse: boolean) => {
    setRows((prev) =>
      prev.map((el) =>
        el.id === id ? { ...el, deltFlg: inUse ? "N" : "Y" } : el,
      ),
    );
  }, []);

  const isClssCdEditable = (row: DetailCodeRow): boolean =>
    Boolean(row.isNew) || (row.clssCd ?? "").trim() === "";

  const loading = Boolean(clssTpCd?.trim()) && (isLoading || isFetching);
  const isDirty = useMemo(
    () =>
      rows.some((row) => {
        if (row.isNew) return true;
        const originalKey = originalRowKeys.get(row.id);
        return (
          originalKey !== undefined &&
          originalKey !== detailPayloadKey(normalizeDetailPayload(row))
        );
      }),
    [originalRowKeys, rows],
  );
  useUnsavedChangesRegistration(isDirty);

  // VER.3: 행추가(중분류 추가)/저장을 공통 리본으로 이전 — 대분류 선택 시에만 가능.
  const setMiddleRibbon = useSystemClassificationRibbon(
    (s) => s.setMiddleRibbon,
  );
  const isSaving = createMutation.isPending || updateMutation.isPending;
  const canUse = Boolean(clssTpCd?.trim()) && !isSaving;
  useEffect(() => {
    setMiddleRibbon({
      add: handleAdd,
      save: () => void handleSaveEditData(),
      isSaving,
      isDirty,
      canAdd: canUse,
      remove: handleRemoveDraft,
      canRemove:
        !isSaving && rows.some((row) => row.id === selectedId && row.isNew),
    });
  });
  useEffect(() => () => setMiddleRibbon(null), [setMiddleRibbon]);

  return (
    <div className="system-classification secondary-classification panel">
      {/* [1004] Review 2026-07-23: 리스트 헤더에 인쇄/검색 아이콘.
          디테일 리스트이므로 검색도 함께 둔다 (UI GUIDE 04. List) */}
      <PanelHeader
        title="중분류코드"
        count={rows.length}
        onSearch={() => setSearchVisible((v) => !v)}
        searchActive={searchVisible}
      />
      <div
        className="secondary-classification__table-scroll notranslate"
        translate="no"
      >
        <DataGrid
          className={`secondary-classification__table notranslate ${searchVisible ? "grid--search-visible" : ""}`}
          ref={gridRef}
          dataSource={rows}
          keyExpr="id"
          showBorders
          allowColumnResizing
          height={"100%"}
          showRowLines
          showColumnLines
          loadPanel={{ enabled: loading }}
          onContentReady={handleContentReady}
          onSelectionChanged={(e) =>
            setSelectedId((e.selectedRowKeys[0] as string | undefined) ?? null)
          }
          onRowUpdated={(e) => {
            setRows((prev) =>
              prev.map((row) =>
                row.id === e.key ? { ...row, ...e.data } : row,
              ),
            );
          }}
          onCellPrepared={(e) => {
            if (e.rowType !== "data" || !e.data || !e.column.dataField) return;
            const dataField = e.column.dataField;
            if (!isDetailPayloadField(dataField)) return;

            const row = e.data as DetailCodeRow;
            const currentPayload = normalizeDetailPayload(row);
            const originalPayload = originalPayloads.get(row.id);
            const currentValue = String(currentPayload[dataField] ?? "");
            const isEdited = row.isNew
              ? currentValue.trim() !== ""
              : originalPayload !== undefined &&
                currentValue !== String(originalPayload[dataField] ?? "");
            const hasRequiredError =
              showRequiredErrors &&
              DETAIL_REQUIRED_FIELD_KEYS.has(dataField) &&
              currentValue.trim() === "";
            // 저장이 중복으로 막힌 행의 코드 칸 — 코드가 아직 쓰이는 동안만
            const hasDuplicateError =
              dataField === "clssCd" &&
              row.id === duplicateRowIdRef.current &&
              isTakenDetailCode(row, rows, existingDetailCodes);

            e.cellElement.classList.toggle("cell-state--edited", isEdited);
            e.cellElement.classList.toggle(
              "cell-state--required-error",
              hasRequiredError || hasDuplicateError,
            );
          }}
          onEditorPreparing={(e) => {
            if (e.parentType !== "dataRow") return;
            const row = e.row?.data as DetailCodeRow | undefined;
            if (!row) return;
            if (
              e.dataField === "clssCd" &&
              (row.clssCd ?? "").trim() !== "" &&
              !row.isNew
            ) {
              e.cancel = true;
            }
            if (e.dataField === "useStDt" && !row.isNew) {
              e.cancel = true;
            }
          }}
          onRowPrepared={(e) => {
            if (e.rowType !== "data") return;
            // toggle — add 만 하면 사용으로 되돌린 행에 흐린 색이 남는다
            e.rowElement?.classList.toggle(
              "row-disabled",
              !isRowInUse(e.data?.deltFlg),
            );
          }}
        >
          <Scrolling
            mode="standard"
            showScrollbar="always"
            useNative={true}
            preloadEnabled
          />
          <Paging enabled={false} />
          {/* 선택 음영 — 선언이 없으면 DevExtreme 기본이 mode:"none" 이라
              selectRows 를 불러도 아무 행도 잡히지 않는다 */}
          <Selection mode="single" />
          <SearchPanel visible={searchVisible} width={220} placeholder="검색" />
          <Editing
            mode="cell"
            allowAdding={false}
            allowDeleting={false}
            allowUpdating={true}
            confirmDelete={false}
            useIcons={false}
            newRowPosition="last"
            editRowKey={editRowKey}
            onEditRowKeyChange={setEditRowKey}
          />
          {/* 폭은 비율로 준다 — 순서 70 · 분류코드 200 · 사용여부 80 이 고정이면 패널을 좁힐 때
              이 세 칸은 그대로이고 나머지 세 칸만 줄어 2px 까지 찌그러졌다 (하산 2026-11-18
              수정사항 4쪽: 모든 칸이 함께 변해야 한다). 1920 기본 배치(목록 910)에서
              82 · 200 · 176 · 176 · 176 · 100 으로 시안(4790:40473)과 비슷하다.
              순서 칸은 머리글(글자 + 필터 아이콘 자리)에 50 쯤 필요해 9% — 1280 화면의 기본
              배치(목록 590)에서도 잘리지 않는다.
              `minWidth` 는 함께 쓰지 않는다 ([1000] 공지사항과 같은 이유) */}
          <Column
            dataField="clssOrdSeq"
            caption="순서"
            width="9%"
            alignment="center"
            cellRender={({ value }) => renderTextCell(value)}
            headerCellRender={({ column }) => (
              <div className="header-custom-title">
                <span>{column.caption}</span>
              </div>
            )}
          />

          <Column
            dataField="clssCd"
            caption="분류코드"
            // 시안 중분류코드 200 (4790:40473) — 1920 기본 배치에서 22%. 90 에서는 가운데 정렬
            // 머리글의 왼쪽 빈칸 16 + 글자 + 필터 16 이 들어가지 않아 * 가 필터 아이콘에 겹쳤다
            // (2026-10-12)
            width="22%"
            alignment="center"
            allowEditing={true}
            headerCellRender={({ column }) => (
              <div className="header-custom-title">
                <span>{column.caption}</span>
                <span className="required-badge">*</span>
              </div>
            )}
            cellRender={({ data, value }) =>
              !isClssCdEditable(data) ? (
                <div
                  className="secondary-classification__category-code-readonly"
                  tabIndex={0}
                >
                  {value ?? ""}
                </div>
              ) : (
                renderTextCell(value)
              )
            }
            editCellRender={({ value, setValue, data }) =>
              !isClssCdEditable(data) ? (
                <div
                  className="secondary-classification__category-code-readonly"
                  tabIndex={0}
                >
                  {value ?? ""}
                </div>
              ) : (
                <CategoryCodeEditCell
                  value={value ?? ""}
                  setValue={setValue}
                  onBlur={() => {}}
                />
              )
            }
          />

          <Column
            dataField="clssDesc"
            caption="분류 설명"
            alignment="center"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{renderTextCell(value)}</div>
            )}
            headerCellRender={({ column }) => (
              <div className="header-custom-title">
                <span>{column.caption}</span>
                <span className="required-badge">*</span>
              </div>
            )}
          />

          <Column
            dataField="useStDt"
            caption="사용 시작"
            alignment="center"
            allowEditing={false}
            dataType="date"
            format="yyyy-MM-dd"
            headerCellRender={({ column }) => (
              <div className="header-custom-title">
                <span>{column.caption}</span>
                <span className="required-badge">*</span>
              </div>
            )}
            cellRender={({ value }) => (
              <div
                className="secondary-classification__start-date-readonly"
                tabIndex={0}
              >
                {formatDateValue(value)}
              </div>
            )}
          />

          <Column
            dataField="useEndDt"
            caption="사용 종료"
            alignment="center"
            dataType="date"
            format="yyyy-MM-dd"
            editorOptions={{ displayFormat: "yyyy-MM-dd" }}
            headerCellRender={({ column }) => (
              <div className="header-custom-title">
                <span>{column.caption}</span>
                <span className="required-badge">*</span>
              </div>
            )}
            cellRender={({ value }) => renderTextCell(formatDateValue(value))}
          />

          <Column
            caption="사용여부"
            // 시안 사용여부 80 (4790:40475). 스위치(48) + 안쪽 여백에 64 가 필요하다 — 11% 면
            // 1280 화면의 기본 배치(목록 590)에서도 들어간다
            width="11%"
            allowEditing={false}
            alignment="center"
            headerCellRender={({ column }) => (
              <div className="header-custom-title">
                <span>{column.caption}</span>
              </div>
            )}
            cellRender={({ data }) => (
              <SwitchButton
                value={isRowInUse(data.deltFlg)}
                onChange={(val) => handleToggle(data.id, val)}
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
    </div>
  );
};
