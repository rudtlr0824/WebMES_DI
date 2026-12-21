import { ConfirmPopup, isRowInUse, PanelHeader, SwitchButton } from "@/shared";
import { extractApiErrorMessage } from "@/shared/lib";
import "./styles.scss";
import { useSystemClassificationRibbon } from "../../model/store";
import {
  DataGrid,
  Column,
  Editing,
  type DataGridRef,
  Paging,
  Scrolling,
  Selection,
} from "devextreme-react/data-grid";
import {
  useRef,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useReducer,
} from "react";
import type {
  CellPreparedEvent,
  RowPreparedEvent,
} from "devextreme/ui/data_grid";
import type { MajorCodeRow } from "./model/types";
import { Guid } from "devextreme/common";
import {
  useCreateSysCode,
  useSysCodeList,
  useUpdateSysCode,
} from "@/entities/sys-code";
import type { SysCodeListItem, SysCodePayload } from "@/entities/sys-code";
import { toast } from "sonner";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import {
  useGridRowFocus,
  type GridInstance,
} from "@/shared/hooks/useGridRowFocus";

const ClssTpCdEditCell = ({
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
      className="major-category__menu-code-input"
      value={local}
      onChange={(e) => setLocal(e.target.value)}
      onBlur={handleBlur}
      autoFocus
    />
  );
};

const renderTextCell = (value: unknown) => (
  <span className="major-category__cell-text" translate="no">
    {value == null ? "" : String(value)}
  </span>
);

const normalizeDeltFlg = (value: string | null | undefined): "N" | "Y" => {
  const normalized = (value ?? "").trim().toUpperCase();
  if (normalized === "Y" || value === "미사용") return "Y";
  return "N";
};

function listItemToRow(item: SysCodeListItem): MajorCodeRow {
  const cd = item.clssTpCd?.trim() ?? "";
  return {
    id: cd || new Guid().toString(),
    clssTpCd: item.clssTpCd ?? "",
    clssTpNm: item.clssTpNm ?? "",
    sysFlg: item.sysFlg ?? "",
    sysAreaCd: item.sysAreaCd ?? "",
    clssCdDesc: item.clssCdDesc ?? "",
    deltFlg: normalizeDeltFlg(item.deltFlg),
    chnlCd: item.chnlCd,
  };
}

const normalizeMajorPayload = (row: MajorCodeRow): SysCodePayload => ({
  clssTpCd: row.clssTpCd.trim(),
  clssTpNm: row.clssTpNm.trim(),
  sysFlg: row.sysFlg.trim(),
  sysAreaCd: row.sysAreaCd.trim(),
  clssCdDesc: row.clssCdDesc.trim(),
  deltFlg: normalizeDeltFlg(row.deltFlg),
});

const majorPayloadKey = (payload: SysCodePayload) =>
  JSON.stringify({
    clssTpCd: payload.clssTpCd,
    clssTpNm: payload.clssTpNm,
    sysFlg: payload.sysFlg,
    sysAreaCd: payload.sysAreaCd,
    clssCdDesc: payload.clssCdDesc,
    deltFlg: payload.deltFlg,
  });

const MAJOR_REQUIRED_FIELDS: {
  key: keyof SysCodePayload;
  caption: string;
}[] = [
  { key: "clssTpCd", caption: "대분류 코드" },
  { key: "clssTpNm", caption: "분류 코드 명" },
  { key: "sysFlg", caption: "구분" },
  { key: "sysAreaCd", caption: "업무 분야" },
];

const MAJOR_PAYLOAD_FIELDS = new Set<keyof SysCodePayload>([
  "clssTpCd",
  "clssTpNm",
  "sysFlg",
  "sysAreaCd",
  "clssCdDesc",
  "deltFlg",
]);
const MAJOR_REQUIRED_FIELD_KEYS = new Set<keyof SysCodePayload>(
  MAJOR_REQUIRED_FIELDS.map(({ key }) => key),
);

const isMajorPayloadField = (value: string): value is keyof SysCodePayload =>
  MAJOR_PAYLOAD_FIELDS.has(value as keyof SysCodePayload);

/**
 * 이미 있는 대분류 코드인지 — 저장 전에 화면에서 먼저 잡는다.
 * 서버도 막아 주지만 (김연식 2026-09-16 에러 메시지 추가), 코드를 다시 고를
 * 사람에게는 요청을 보내기 전에 알려 주는 편이 빠르다.
 */
const findDuplicateMajorRow = (
  rowsToCreate: MajorCodeRow[],
  existingCodes: Set<string>,
): MajorCodeRow | null => {
  const seen = new Set<string>();
  for (const row of rowsToCreate) {
    const code = row.clssTpCd.trim().toUpperCase();
    if (!code) continue;
    if (existingCodes.has(code) || seen.has(code)) return row;
    seen.add(code);
  }
  return null;
};

/** 이 행의 코드가 이미 쓰이고 있는지 — 등록된 코드 또는 다른 신규 행 */
const isTakenMajorCode = (
  row: MajorCodeRow,
  allRows: MajorCodeRow[],
  existingCodes: Set<string>,
): boolean => {
  const code = row.clssTpCd.trim().toUpperCase();
  if (!code) return false;
  if (existingCodes.has(code)) return true;
  return allRows.some(
    (other) =>
      other.isNew &&
      other.id !== row.id &&
      other.clssTpCd.trim().toUpperCase() === code,
  );
};

const getMissingMajorField = (payload: SysCodePayload) =>
  MAJOR_REQUIRED_FIELDS.find((f) => !String(payload[f.key] ?? "").trim()) ??
  null;

const mergeRowsWithState = (
  gridRows: MajorCodeRow[],
  stateRows: MajorCodeRow[],
): MajorCodeRow[] => {
  const stateById = new Map(stateRows.map((row) => [row.id, row]));
  return gridRows.map((row) => {
    const stateRow = stateById.get(row.id);
    return stateRow ? { ...row, deltFlg: stateRow.deltFlg } : row;
  });
};

/**
 * 미사용 행을 흐리게 한다. 컴포넌트 밖에 둔다 — 렌더마다 새 함수를 넘기면 DevExtreme 가
 * 표 전체를 다시 그린다 (onRowPrepared · onCellPrepared 옵션이 바뀌면 그렇다). 대분류를
 * 고를 때마다 그렇게 다시 그려져, 누른 칸이 마우스를 떼기 전에 새로 만들어지고 클릭이
 * 그리드에 닿지 않았다 (하산 2026-11-18 수정사항 5쪽 — 아래 handleCellPrepared 설명).
 * 고른 행의 색은 그리드의 선택(dx-selection)이 칠한다 — 같은 색이라 따로 칠하지 않는다
 */
const markUnusedRow = (e: RowPreparedEvent) => {
  if (e.rowType !== "data" || !e.data) return;
  const row = e.data as MajorCodeRow;
  e.rowElement?.classList.toggle("row-disabled", !isRowInUse(row.deltFlg));
};

/**
 * 선택 색(dx-selection)이 실제 선택과 어긋난 행의 순번. 목록과 선택이 한꺼번에 바뀌면
 * (`추가`: 새 행이 붙으며 선택이 그 행으로 옮겨진다) DevExtreme 가 선택이 바뀌기 전의
 * 표시로 행을 그려, 앞에 고른 행에 선택 색이 남는다. 예전에는 렌더마다 표 전체를 다시
 * 그려서 가려져 있었다
 */
const findStaleSelectionRows = (grid: GridInstance): number[] =>
  grid
    .getVisibleRows()
    .filter((row) => {
      if (row.rowType !== "data") return false;
      const rowEl = grid.getRowElement(row.rowIndex)?.[0] as
        | Element
        | undefined;
      return (
        rowEl != null &&
        rowEl.classList.contains("dx-selection") !== grid.isRowSelected(row.key)
      );
    })
    .map((row) => row.rowIndex);

const getSelectableClssTpCd = (
  row: MajorCodeRow | undefined,
): string | null => {
  // Draft rows have a GUID key (not their clssTpCd) and no detail data, so
  // selecting them would re-render and cancel the in-progress cell edit.
  if (!row || row.isNew) return null;
  const clssTpCd = row.clssTpCd?.trim();
  return clssTpCd || null;
};

export type MajorCategoryProps = {
  selectedClssTpCd: string | null;
  onSelectClssTp: (clssTpCd: string | null) => void;
  /** 값이 바뀌면 그리드의 선택·포커스를 `selectedClssTpCd` 로 되돌린다 */
  selectionResync?: number;
  /** 조회단 `검색` 글자 — 대분류 목록을 바로 거른다 (비우면 전체) */
  searchText?: string;
};

// Stable reference so the effect below doesn't loop when data is undefined.
const EMPTY_MAJOR_LIST: SysCodeListItem[] = [];

export const MajorCategory = ({
  selectedClssTpCd,
  onSelectClssTp,
  selectionResync = 0,
  searchText = "",
}: MajorCategoryProps) => {
  const { data, isLoading } = useSysCodeList();
  const apiList = data ?? EMPTY_MAJOR_LIST;
  /**
   * 렌더마다 새 객체를 넘기면 DevExtreme 가 loadPanel 이 바뀐 것으로 보고 행 표의 참조를
   * 비운다 (rowsView optionChanged → `_tableElement = null`). 검색으로 `전체 N건` 이 바뀌어
   * 다시 렌더되면 그 뒤로는 누른 행을 찾지 못해(rowIndex -1) 행이 선택되지 않았다 (검수3 #44)
   */
  const loadPanel = useMemo(() => ({ enabled: isLoading }), [isLoading]);
  const createMutation = useCreateSysCode();
  const updateMutation = useUpdateSysCode();
  const [rows, setRows] = useState<MajorCodeRow[]>([]);
  /**
   * 그리드에서 칸을 고치면 올라가는 번호. 그리드는 고친 값을 `rows` 의 그 행 객체에 바로
   * 써 넣는다 (배열을 그대로 dataSource 로 쓴다). 예전에는 그때 `rows` 를 새 배열로 바꿔
   * 그리드가 목록을 처음부터 다시 실었고, 방금 연 다음 칸의 편집기가 다시 만들어지며
   * 커서를 잃었다 — 값을 치고 다른 칸을 누르면 칸은 열리는데 커서가 없었다. 배열은 그대로
   * 두고 이 번호만 올려 `저장` 버튼(isDirty)을 다시 계산한다
   */
  const [rowsVersion, bumpRowsVersion] = useReducer((n: number) => n + 1, 0);
  const [editRowKey, setEditRowKey] = useState<string | null>(null);
  const [showRequiredErrors, setShowRequiredErrors] = useState(false);
  /** 저장이 막힌 이유 — 중복 코드 안내 등. 열려 있으면 팝업으로 보여 준다 */
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [pendingEditRowKey, setPendingEditRowKey] = useState<string | null>(
    null,
  );

  const gridRef = useRef<DataGridRef>(null);

  /**
   * 조회단 `검색` — 대분류코드 · 분류코드명 · 구분 · 업무분야 · 코드설명에 글자가 들어간
   * 대분류만 보인다. 편집 중인 행 목록(rows)은 그대로 두고 그리드 검색으로 거른다
   * (리스트 헤더 검색과 같은 searchByText). 예전에는 검색칸 글자를 아무 데도 쓰지
   * 않아 `검색` 을 눌러도 목록이 다시 불러와지기만 했다 (검수3 #30, 2026-10-27)
   */
  /**
   * 검색으로 목록이 바뀌는 동안 그리드는 포커스를 같은 순번의 다른 행으로 옮긴다 —
   * 그 포커스 변경이 대분류 선택으로 이어지면 글자만 쳤는데 오른쪽 중분류가 바뀌고,
   * 고른 행이 숨으면 포커스가 없는 행에 남아 다음 클릭도 먹히지 않았다. 검색을 거는
   * 동안의 포커스 · 선택 변경은 무시하고, 다 그려지면 포커스를 고른 행(없으면 비움)으로 맞춘다
   */
  const searchingRef = useRef(false);
  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    searchingRef.current = true;
    grid.searchByText(searchText.trim());
  }, [searchText]);
  /** 검색으로 걸러 보이는 행 수 — 헤더의 `전체 N건` 이 거른 결과를 따른다 */
  const [shownCount, setShownCount] = useState<number | null>(null);

  /**
   * 이동을 `취소` 하면 선택된 대분류는 그대로지만, 그리드는 클릭한 행으로
   * 이미 선택·포커스를 옮겨 놓았다. prop 값이 안 바뀌어 그리드가 스스로
   * 돌아오지 않으므로 API 로 원래 행을 다시 잡는다.
   */
  useEffect(() => {
    if (!selectionResync || !selectedClssTpCd) return;
    const grid = gridRef.current?.instance();
    if (!grid) return;
    void grid.selectRows([selectedClssTpCd], false);
    grid.option("focusedRowKey", selectedClssTpCd);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectionResync]);
  /**
   * 추가/저장한 행을 선택하고 그 위치까지 스크롤한다. 그 순간에는 그리드 내부
   * 데이터에 아직 그 행이 없어서 selectedRowKeys 로는 옮겨지지 않는다 — 훅이
   * 행이 그려진 뒤(onContentReady) 적용한다.
   */
  const { focusRow, onContentReady: handleContentReady } =
    useGridRowFocus<MajorCodeRow>(gridRef);
  /** 선택 색이 어긋나 방금 다시 그린 행들 (onContentReady 설명) */
  const repaintedStaleRef = useRef("");
  /**
   * 저장이 중복 코드로 막힌 신규 행의 id. 이 행의 대분류 코드 칸을 빨갛게
   * 표시한다 — 코드를 비어 있는 코드로 바꾸면 표시는 저절로 사라진다
   * (onCellPrepared 가 매번 다시 판정). 그리드 콜백이 최신 값을 읽도록 ref.
   */
  const duplicateRowIdRef = useRef<string | null>(null);
  /** 중복 안내 팝업을 닫은 뒤 이 행의 코드 칸을 열어 준다 */
  const focusAfterNoticeRef = useRef<string | null>(null);
  /**
   * 저장 전 신규 행의 선택. `selectedClssTpCd` 는 코드라 아직 코드가 없는
   * 드래프트를 가리킬 수 없어서 그리드 키(id)를 따로 들고 있는다.
   */
  const [draftSelectedId, setDraftSelectedId] = useState<string | null>(null);
  /** 추가하기 전에 고른 대분류 — 새 행을 지우면 이 행으로 돌아간다 */
  const beforeAddRef = useRef<string | null>(null);
  const originalPayloads = useMemo(() => {
    const entries = apiList.map((item) => {
      const row = listItemToRow(item);
      return [row.id, normalizeMajorPayload(row)] as const;
    });
    return new Map(entries);
  }, [apiList]);
  /** 이미 등록된 대분류 코드 (대소문자 무시) */
  const existingMajorCodes = useMemo(
    () =>
      new Set(
        apiList
          .map((item) => (item.clssTpCd ?? "").trim().toUpperCase())
          .filter(Boolean),
      ),
    [apiList],
  );
  const originalRowKeys = useMemo(() => {
    const entries = Array.from(
      originalPayloads,
      ([id, payload]) => [id, majorPayloadKey(payload)] as const,
    );
    return new Map(entries);
  }, [originalPayloads]);

  useEffect(() => {
    setRows((prev) => {
      const mapped = apiList.map(listItemToRow);
      const drafts = prev.filter((r) => r.isNew);
      // 저장 전 새 행은 목록 맨 아래 — 10-07 재테스트 Q5 "추가 시 새 행은 맨 아래, 포커스도 그 행"
      return [...mapped, ...drafts];
    });
  }, [apiList]);

  const handleAdd = () => {
    const existingDraft = rows.find((row) => row.isNew);
    if (existingDraft) {
      setPendingEditRowKey(existingDraft.id);
      focusRow(existingDraft.id, { edit: true });
      return;
    }

    const key = new Guid().toString();
    const newRow: MajorCodeRow = {
      id: key,
      clssTpCd: "",
      clssTpNm: "",
      sysFlg: "U",
      sysAreaCd: "",
      clssCdDesc: "",
      deltFlg: "N",
      isNew: true,
    };
    setRows((prev) => [...prev, newRow]);
    setPendingEditRowKey(key);
    if (selectedClssTpCd) beforeAddRef.current = selectedClssTpCd;
    // 선택 음영을 추가된 행으로 옮긴다. 저장 전 행은 중분류의 부모가 될 수
    // 없으므로 중분류 선택은 비운다 (기존에는 이전 대분류가 그대로 남았다).
    // 새 행은 맨 아래에 붙는다 — 그 행까지 내려가 선택하고 첫 칸을 연다
    // (10-07 Q4·Q5)
    focusRow(key, { edit: true });
    setDraftSelectedId(key);
    onSelectClssTp(null);
  };

  useEffect(() => {
    if (!pendingEditRowKey) return;
    if (!rows.some((row) => row.id === pendingEditRowKey)) return;

    gridRef.current?.instance().pageIndex(0);
    setEditRowKey(pendingEditRowKey);
    setPendingEditRowKey(null);
  }, [pendingEditRowKey, rows]);

  /**
   * 리본 `삭제` — 실수로 추가한 빈 행을 뺀다 (검수3 메모: "빈행 추가시 빈행 삭제하는 방법").
   * 대분류 삭제 API 가 없어 저장 안 한 새 행만 지운다. 지우면 추가하기 전에 고른 대분류로 돌아간다
   */
  const handleRemoveDraft = () => {
    const id = draftSelectedId;
    if (!id || !rows.some((row) => row.id === id && row.isNew)) return;
    gridRef.current?.instance()?.cancelEditData();
    setRows((prev) => prev.filter((row) => row.id !== id));
    setEditRowKey(null);
    setDraftSelectedId(null);
    setShowRequiredErrors(false);
    if (duplicateRowIdRef.current === id) duplicateRowIdRef.current = null;
    const back =
      beforeAddRef.current ?? apiList[0]?.clssTpCd?.trim() ?? null;
    if (back) {
      focusRow(back);
      onSelectClssTp(back);
    }
  };

  const handleSaveEditData = async () => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    setShowRequiredErrors(true);
    await grid.saveEditData();
    const visibleRows = mergeRowsWithState(
      grid.getDataSource().items() as MajorCodeRow[],
      rows,
    );
    const rowsToCreate = visibleRows.filter((row) => row.isNew);
    const rowsToUpdate = visibleRows.filter((row) => {
      if (row.isNew) return false;
      const originalKey = originalRowKeys.get(row.id);
      if (!originalKey) return false;
      return originalKey !== majorPayloadKey(normalizeMajorPayload(row));
    });
    const payloadsToCreate = rowsToCreate.map(normalizeMajorPayload);
    const payloadsToUpdate = rowsToUpdate.map(normalizeMajorPayload);
    const allPayloads = [...payloadsToCreate, ...payloadsToUpdate];

    if (allPayloads.length === 0) {
      toast.warning("저장할 변경 사항이 없습니다.");
      return;
    }

    const rowsToSave = [...rowsToCreate, ...rowsToUpdate];
    const missing = allPayloads
      .map((payload, index) => ({
        row: rowsToSave[index],
        field: getMissingMajorField(payload),
      }))
      .find(({ field }) => field !== null);
    if (missing?.field) {
      toast.warning(`[${missing.field.caption}]을(를) 입력해주세요.`);
      focusRow(missing.row.id, { edit: missing.field.key });
      return;
    }

    const duplicateRow = findDuplicateMajorRow(
      rowsToCreate,
      existingMajorCodes,
    );
    if (duplicateRow) {
      // 입력한 다른 칸은 그대로 두고, 고쳐야 할 칸만 짚어 준다
      duplicateRowIdRef.current = duplicateRow.id;
      focusAfterNoticeRef.current = duplicateRow.id;
      const rowIndex = grid.getRowIndexByKey(duplicateRow.id);
      if (rowIndex >= 0) grid.repaintRows([rowIndex]);
      setNoticeMessage(
        `이미 등록된 코드입니다. [${duplicateRow.clssTpCd.trim()}]`,
      );
      return;
    }
    duplicateRowIdRef.current = null;

    try {
      for (const payload of payloadsToCreate) {
        await createMutation.mutateAsync(payload);
      }
      for (const payload of payloadsToUpdate) {
        await updateMutation.mutateAsync(payload);
      }
      // Drop committed drafts so the refetch doesn't duplicate them and they
      // are not re-created on the next save.
      // 저장된 신규 대분류를 선택 상태로 남긴다 — 곧바로 중분류를 등록할 수
      // 있게. 서버에서 내려온 행의 id 는 clssTpCd 와 같다.
      const createdCode = payloadsToCreate[0]?.clssTpCd?.trim() ?? "";
      setDraftSelectedId(null);
      if (createdCode) {
        focusRow(createdCode);
        onSelectClssTp(createdCode);
      } else {
        // 수정만 했으면 고친 행(선택 중인 행 우선)을 재조회 뒤에도 보여 준다
        const target =
          rowsToUpdate.find((r) => r.id === selectedClssTpCd) ??
          rowsToUpdate[rowsToUpdate.length - 1];
        if (target) focusRow(target.id);
      }
      setRows((prev) => prev.filter((r) => !r.isNew));
      setEditRowKey(null);
      setShowRequiredErrors(false);
      toast.success("저장되었습니다.");
    } catch (error) {
      // 중복 코드처럼 서버가 이유를 알려 준 경우에는 그 문구를 그대로 보여 준다.
      setNoticeMessage(
        extractApiErrorMessage(error, "저장에 실패했습니다."),
      );
    }
  };

  /**
   * 중복 안내 팝업이 닫히면 그 행을 선택하고 대분류 코드 칸을 편집 상태로 연다.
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
      setDraftSelectedId(id);
      void grid.selectRows([id], false);
      grid.editCell(rowIndex, "clssTpCd");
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

  /**
   * 고친 칸 · 비어 있는 필수 칸 · 중복 코드 칸 표시. 표시에 쓰는 값이 바뀔 때만 새 함수가
   * 된다 — 예전에는 렌더마다 새 함수라, 대분류를 고르기만 해도 DevExtreme 가 표 전체를
   * 다시 그렸다. 그리드는 칸을 누르는 순간(pointerdown) 포커스 행을 옮기고 그때 대분류가
   * 바뀌므로, 마우스를 떼기 전에 누른 칸이 새로 만들어져 클릭이 그리드에 닿지 않았다:
   * 다른 행의 편집 칸은 한 번 누르면 행만 골라지고 한 번 더 눌러야 열렸고, 편집 중에
   * 다른 행을 누르면 선택은 새 행인데 편집기는 앞의 행에 남았다 (하산 2026-11-18 수정사항 5쪽)
   */
  const handleCellPrepared = useCallback(
    (e: CellPreparedEvent) => {
      if (e.rowType !== "data" || !e.data || !e.column.dataField) return;
      const dataField = e.column.dataField;
      if (!isMajorPayloadField(dataField)) return;

      const row = e.data as MajorCodeRow;
      const currentPayload = normalizeMajorPayload(row);
      const originalPayload = originalPayloads.get(row.id);
      const currentValue = String(currentPayload[dataField] ?? "");
      const isEdited = row.isNew
        ? currentValue.trim() !== ""
        : originalPayload !== undefined &&
          currentValue !== String(originalPayload[dataField] ?? "");
      const hasRequiredError =
        showRequiredErrors &&
        MAJOR_REQUIRED_FIELD_KEYS.has(dataField) &&
        currentValue.trim() === "";
      // 저장이 중복으로 막힌 행의 코드 칸 — 코드가 아직 쓰이는 동안만
      const hasDuplicateError =
        dataField === "clssTpCd" &&
        row.id === duplicateRowIdRef.current &&
        isTakenMajorCode(row, rows, existingMajorCodes);

      e.cellElement.classList.toggle("cell-state--edited", isEdited);
      e.cellElement.classList.toggle(
        "cell-state--required-error",
        hasRequiredError || hasDuplicateError,
      );
    },
    [originalPayloads, showRequiredErrors, rows, existingMajorCodes],
  );

  const isClssTpCdEditable = (row: MajorCodeRow): boolean =>
    Boolean(row.isNew) || (row.clssTpCd ?? "").trim() === "";
  const selectedRowKeys = draftSelectedId
    ? [draftSelectedId]
    : selectedClssTpCd
      ? [selectedClssTpCd]
      : [];
  const isDirty = useMemo(
    () =>
      rows.some((row) => {
        if (row.isNew) return true;
        const originalKey = originalRowKeys.get(row.id);
        return (
          originalKey !== undefined &&
          originalKey !== majorPayloadKey(normalizeMajorPayload(row))
        );
      }),
    // 그리드가 `rows` 의 행 객체를 제자리에서 고친다 — 배열이 같아도 rowsVersion 이 오르면 다시 센다
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [originalRowKeys, rows, rowsVersion],
  );
  useUnsavedChangesRegistration(isDirty);

  // VER.3: 추가/저장을 공통 리본으로 이전 — 핸들러는 이 패널에 유지하고
  // 스토어 버스로 올린다. 매 렌더마다 최신 핸들러/상태를 반영한다.
  const setMajorRibbon = useSystemClassificationRibbon((s) => s.setMajorRibbon);
  const isSaving = createMutation.isPending || updateMutation.isPending;
  useEffect(() => {
    setMajorRibbon({
      add: handleAdd,
      save: () => void handleSaveEditData(),
      isSaving,
      isDirty,
      canAdd: !isSaving,
      remove: handleRemoveDraft,
      canRemove:
        !isSaving &&
        rows.some((row) => row.id === draftSelectedId && row.isNew),
    });
  });
  useEffect(() => () => setMajorRibbon(null), [setMajorRibbon]);

  return (
    <div className="system-classification major-category panel">
      {/* [1004] Review 2026-07-23: 리스트 헤더에 인쇄 아이콘.
          마스터 리스트라 검색은 두지 않는다 (UI GUIDE 04. List) */}
      {/* VER.3 [1004] 4790:40210 — 제목·컬럼명은 시안 그대로 붙여 쓴다 (필수 * 는 유지, 2026-10-12) */}
      <PanelHeader
        title="대분류코드"
        count={searchText.trim() ? (shownCount ?? rows.length) : rows.length}
      />
      <div className="major__table-scroll notranslate" translate="no">
        <DataGrid
          className="major__table notranslate"
          ref={gridRef}
          dataSource={rows}
          showBorders
          allowColumnResizing
          keyExpr="id"
          selectedRowKeys={selectedRowKeys}
          showRowLines
          height={"100%"}
          showColumnLines
          loadPanel={loadPanel}
          onContentReady={(e) => {
            // 선택 색이 어긋난 행만 다시 그린다. 같은 행들을 연달아 두 번 그리지는 않는다 —
            // 다시 그려도 그대로면 되풀이하지 않는다
            const stale = findStaleSelectionRows(e.component);
            const staleKey = stale.join(",");
            if (stale.length > 0 && staleKey !== repaintedStaleRef.current) {
              e.component.repaintRows(stale);
            }
            repaintedStaleRef.current = staleKey;
            handleContentReady();
            setShownCount(e.component.totalCount());
            if (!searchingRef.current) return;
            const shown = e.component
              .getVisibleRows()
              .some((row) => row.key === selectedClssTpCd);
            if (shown) e.component.option("focusedRowKey", selectedClssTpCd);
            else e.component.option("focusedRowIndex", -1);
            window.setTimeout(() => {
              searchingRef.current = false;
            });
          }}
          focusedRowEnabled
          // 새 행을 고른 동안에는 포커스 행도 그 행이다. 비워 두면(undefined) 그리드가 방금
          // 옮긴 포커스를 되돌리며 표를 다시 그려, 새 행의 칸을 눌러도 편집이 열리지 않았다
          focusedRowKey={draftSelectedId ?? selectedClssTpCd ?? undefined}
          onRowClick={(e) => {
            // 저장 안 한 새 행을 다시 누르면 그 행을 고른다 — 리본 `삭제` 대상
            if ((e.data as MajorCodeRow | undefined)?.isNew) {
              setDraftSelectedId((e.data as MajorCodeRow).id);
              return;
            }
            const clssTpCd = getSelectableClssTpCd(e.data as MajorCodeRow);
            if (clssTpCd) setDraftSelectedId(null);
            if (clssTpCd && clssTpCd !== selectedClssTpCd) {
              onSelectClssTp(clssTpCd);
            }
          }}
          onSelectionChanged={(e) => {
            if (searchingRef.current) return;
            const row = e.selectedRowsData[0] as MajorCodeRow | undefined;
            const clssTpCd = getSelectableClssTpCd(row);
            if (clssTpCd && clssTpCd !== selectedClssTpCd) {
              onSelectClssTp(clssTpCd);
            }
          }}
          onFocusedRowChanged={(e) => {
            if (searchingRef.current) return;
            const row = e.row?.data as MajorCodeRow | undefined;
            // 칸을 눌러 편집이 열리면 onRowClick 이 오지 않는다 — 선택은 포커스로 따라간다.
            // 새 행이면 그 행을 고르고(리본 `삭제` 대상) `추가` 때처럼 중분류 선택을 비운다 —
            // 비우지 않으면 고른 대분류(focusedRowKey)가 포커스를 바로 되가져갔다.
            // 저장된 행이면 새 행 선택을 푼다
            if (row?.isNew) {
              setDraftSelectedId(row.id);
              if (selectedClssTpCd) {
                beforeAddRef.current = selectedClssTpCd;
                onSelectClssTp(null);
              }
              return;
            }
            const clssTpCd = getSelectableClssTpCd(row);
            if (clssTpCd) setDraftSelectedId(null);
            if (clssTpCd && clssTpCd !== selectedClssTpCd) {
              onSelectClssTp(clssTpCd);
            }
          }}
          onRowUpdated={bumpRowsVersion}
          onCellPrepared={handleCellPrepared}
          onEditorPreparing={(e) => {
            if (e.dataField === "clssTpCd" && e.parentType === "dataRow") {
              const row = e.row?.data as MajorCodeRow | undefined;
              if (row && !isClssTpCdEditable(row)) {
                e.cancel = true;
              }
            }
          }}
          onRowPrepared={markUnusedRow}
        >
          <Selection mode="single" />
          <Scrolling
            mode="standard"
            showScrollbar="always"
            useNative={true}
            preloadEnabled
          />
          <Paging enabled={false} />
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
          <Column
            dataField="clssTpCd"
            caption="대분류코드"
            alignment="center"
            allowEditing={true}
            headerCellRender={({ column }) => (
              <div className="header-custom-title">
                <span>{column.caption}</span>
                <span className="required-badge">*</span>
              </div>
            )}
            cellRender={({ data, value }) =>
              !isClssTpCdEditable(data) ? (
                <div
                  className="major-category__menu-code-readonly"
                  tabIndex={0}
                >
                  {value ?? ""}
                </div>
              ) : (
                renderTextCell(value)
              )
            }
            editCellRender={({ value, setValue, data }) =>
              !isClssTpCdEditable(data) ? (
                <div
                  className="major-category__menu-code-readonly"
                  tabIndex={0}
                >
                  {value ?? ""}
                </div>
              ) : (
                <ClssTpCdEditCell
                  value={value ?? ""}
                  setValue={setValue}
                  onBlur={() => {}}
                />
              )
            }
          />
          <Column
            dataField="clssTpNm"
            caption="분류코드명"
            alignment="center"
            // 시안: 가운데 정렬 (코드설명만 왼쪽)
            cellRender={({ value }) => renderTextCell(value)}
            headerCellRender={({ column }) => (
              <div className="header-custom-title">
                <span>{column.caption}</span>
                <span className="required-badge">*</span>
              </div>
            )}
          />
          <Column
            dataField="sysFlg"
            caption="구분"
            alignment="center"
            // 시안 열 폭: 구분 50 · 사용여부 80, 나머지 네 열은 남는 폭을 똑같이 나눈다.
            // 50 에는 머리글 필터 아이콘이 글자와 겹쳐 이 열만 필터를 끈다 (시안에도 없다, 2026-10-12)
            width={50}
            allowHeaderFiltering={false}
            cellRender={({ value }) => renderTextCell(value)}
            headerCellRender={({ column }) => (
              <div className="header-custom-title">
                <span>{column.caption}</span>
                <span className="required-badge">*</span>
              </div>
            )}
          />
          <Column
            dataField="sysAreaCd"
            caption="업무분야"
            alignment="center"
            cellRender={({ value }) => renderTextCell(value)}
            headerCellRender={({ column }) => (
              <div className="header-custom-title">
                <span>{column.caption}</span>
                <span className="required-badge">*</span>
              </div>
            )}
          />
          <Column
            dataField="clssCdDesc"
            caption="코드설명"
            alignment="center"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{renderTextCell(value)}</div>
            )}
            headerCellRender={({ column }) => (
              <div className="header-custom-title">
                <span>{column.caption}</span>
              </div>
            )}
          />
          <Column
            caption="사용여부"
            alignment="center"
            width={80}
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
            editCellRender={({ data, component }) => (
              <SwitchButton
                value={isRowInUse(data.deltFlg)}
                onChange={(newValue) => {
                  handleToggle(data.id, newValue);
                  component.saveEditData();
                }}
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
