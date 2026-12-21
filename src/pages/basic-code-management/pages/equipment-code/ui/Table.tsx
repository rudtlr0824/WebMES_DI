import "./styles.scss";
import {
  DataGrid,
  Column,
  Editing,
  LoadPanel,
} from "devextreme-react/data-grid";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CodeSelectBox } from "@/shared";
import Guid from "devextreme/core/guid";
import { useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import { useSysCodeByClass } from "@/entities/sys-code";
import type { EquipmentCode, EquipmentCodePopupType } from "../model/types";
import { useEqDeleteMutation, useEqListQuery, useEqSaveMutation } from "../api";
import { useImmutableCellStyle } from "@/shared/hooks/useImmutableCellStyle";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import { EquipmentCodePopupInitializer } from "./PopupInitializer";
import { extractApiErrorMessage } from "@/shared/lib";
import { useTabStateWhen } from "@/shared/hooks/useTabState";

const EQ_TYPE_CLASS_CODE = "L-700";
const WORKPLACE_CLASS_CODE = "L-999";

type RequiredFieldError = { field: keyof EquipmentCode; caption: string };
type CodeOption = { code: string; name: string };

const EQUIPMENT_REQUIRED_FIELDS = new Set<keyof EquipmentCode>([
  "prodEqNo",
  "eqNm",
  "eqSzNm",
  "eqPurYrmon",
  "inspDt",
  "ballStarAreaCtnt",
]);

const requiredHeader = (caption: string) => (
  <div className="equipment-code__required-header">
    <span>{caption}</span>
    <span className="required-badge">*</span>
  </div>
);

function toCodeOption(item: unknown): CodeOption | null {
  if (!item || typeof item !== "object") return null;
  const rec = item as Record<string, unknown>;
  const code = String(
    rec.clssCd ?? rec.code ?? rec.value ?? rec.cd ?? "",
  ).trim();
  const name = String(
    rec.clssDesc ?? rec.clssCdDesc ?? rec.name ?? rec.label ?? code,
  ).trim();
  if (!code) return null;
  return { code, name: name || code };
}

function nextRn(rows: EquipmentCode[]): number {
  if (rows.length === 0) return 1;
  return Math.max(...rows.map((r) => r.rn ?? 0)) + 1;
}

function getTodayYearMonth(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}${m}`;
}

function sanitizeYearMonthValue(value: unknown): string {
  const digits = String(value ?? "")
    .replace(/\D/g, "")
    .slice(0, 6);
  if (digits.length < 6) return digits;
  const m = Number(digits.slice(4, 6));
  if (m < 1 || m > 12) return digits.slice(0, 4);
  return digits;
}

function newEquipmentDraftRow(id: string, rn: number): EquipmentCode {
  const today = new Date().toISOString().slice(0, 10);
  const todayYm = getTodayYearMonth();
  return {
    id,
    isNew: true,
    rn,
    eqMdlNm: "",
    eqImg: "",
    eqSnorNo: "",
    eqSnorImg: "",
    eqTpNm: "",
    eqTpCd: "",
    prodEqNo: "",
    eqNm: "",
    eqSzNm: "",
    eqQty: 0,
    eqMkrNm: "",
    eqPurAmt: 0,
    eqPurYrmon: todayYm,
    eqGrdCd: "",
    inspDt: today,
    mnMtrCsmCtnt: "",
    ballStarAreaCtnt: "",
    usgDesc: "",
    eqLocCd: "",
    eqLocNm: "",
    eqDesc: "",
    chnlCd: "",
  };
}

function rowMatchesSearch(row: EquipmentCode, term: string): boolean {
  if (!term) return true;
  const hay = [
    String(row.rn ?? ""),
    row.eqTpCd,
    row.eqTpNm,
    row.prodEqNo,
    row.eqMdlNm,
    row.eqSnorNo,
    row.eqNm,
    row.eqSzNm,
    String(row.eqQty ?? ""),
    row.eqMkrNm,
    String(row.eqPurAmt ?? ""),
    row.eqPurYrmon,
    row.eqGrdCd,
    row.inspDt,
    row.mnMtrCsmCtnt,
    row.ballStarAreaCtnt,
    row.usgDesc,
    row.eqLocCd,
    row.eqLocNm,
    row.eqDesc,
    row.chnlCd,
  ]
    .join(" ")
    .toLowerCase();
  return hay.includes(term);
}

// Figma [1106] 필수: 설비코드 / 설비명 / 규격 / 구입년월 / 점검일자 / 적정인원
// (설비유형·작업장은 필수 아님)
function validateRequired(row: EquipmentCode): RequiredFieldError | null {
  if (!row.prodEqNo?.trim()) return { field: "prodEqNo", caption: "설비코드" };
  if (!row.eqNm?.trim()) return { field: "eqNm", caption: "설비명" };
  if (!row.eqSzNm?.trim()) return { field: "eqSzNm", caption: "규격" };
  if (!row.eqPurYrmon?.trim())
    return { field: "eqPurYrmon", caption: "구입년월" };
  if (!row.inspDt?.trim()) return { field: "inspDt", caption: "점검일자" };
  if (!row.ballStarAreaCtnt?.trim()) {
    return { field: "ballStarAreaCtnt", caption: "적정인원" };
  }
  return null;
}

type EquipmentCodeTableProps = {
  /** 조회 클릭 카운터 — 증가 시 미저장 행 초기화 + 재조회 */
  searchTick?: number;
};

export const EquipmentCodeTable = ({
  searchTick = 0,
}: EquipmentCodeTableProps) => {
  const [popupType, setPopupType] = useState<EquipmentCodePopupType>("initial");
  const [popupMsg, setPopupMsg] = useState("");
  const [sourceRows, setSourceRows] = useState<EquipmentCode[]>([]);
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
    { immutableDataFields: ["prodEqNo"] },
  );

  const listQuery = useEqListQuery();
  const saveMutation = useEqSaveMutation();
  const deleteMutation = useEqDeleteMutation();
  const eqTypeCodeQuery = useSysCodeByClass(EQ_TYPE_CLASS_CODE);
  const eqLocCodeQuery = useSysCodeByClass(WORKPLACE_CLASS_CODE);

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

  // 조회 클릭 → 미저장(추가) 행 폐기, 편집/선택/모드 해제 후 서버 데이터로 초기화 + 재조회
  useEffect(() => {
    if (searchTick === 0) return;
    const grid = gridRef.current?.instance();
    grid?.cancelEditData();
    setEditRowKey(null);
    setSelectedRowKeys([]);
    setHasPendingChanges(false);
    setEditedCells(new Set());
    setShowRequiredErrors(false);
    setSourceRows(listQuery.data ?? []);
    void listQuery.refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTick]);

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

  const eqTypeLookup = useMemo<CodeOption[]>(() => {
    if (eqTypeCodeQuery.data && eqTypeCodeQuery.data.length > 0) {
      const options = eqTypeCodeQuery.data
        .map((item) => toCodeOption(item))
        .filter((v): v is CodeOption => v !== null);
      if (options.length > 0) return options;
    }
    const map = new Map<string, string>();
    sourceRows.forEach((r) => {
      const code = String(r.eqTpCd ?? "").trim();
      if (!code) return;
      map.set(code, String(r.eqTpNm ?? "").trim() || code);
    });
    return Array.from(map.entries()).map(([code, name]) => ({ code, name }));
  }, [eqTypeCodeQuery.data, sourceRows]);

  const eqTypeNameByCode = useMemo(
    () => new Map(eqTypeLookup.map((it) => [it.code, it.name])),
    [eqTypeLookup],
  );
  const eqTypeCodeByName = useMemo(
    () => new Map(eqTypeLookup.map((it) => [it.name, it.code])),
    [eqTypeLookup],
  );

  const eqLocLookup = useMemo<CodeOption[]>(() => {
    if (eqLocCodeQuery.data && eqLocCodeQuery.data.length > 0) {
      const options = eqLocCodeQuery.data
        .map((item) => toCodeOption(item))
        .filter((v): v is CodeOption => v !== null);
      if (options.length > 0) return options;
    }
    const map = new Map<string, string>();
    sourceRows.forEach((r) => {
      const code = String(r.eqLocCd ?? "").trim();
      if (!code) return;
      map.set(code, String(r.eqLocNm ?? "").trim() || code);
    });
    return Array.from(map.entries()).map(([code, name]) => ({ code, name }));
  }, [eqLocCodeQuery.data, sourceRows]);

  const eqLocNameByCode = useMemo(
    () => new Map(eqLocLookup.map((it) => [it.code, it.name])),
    [eqLocLookup],
  );

  // A안: 설비유형/작업장 콤보 — 셀은 코드명(eqTpNm/eqLocNm)을 저장하므로(valueExpr=name)
  // 옵션의 value 를 name 으로 둔다. 드롭다운은 코드/코드명 2컬럼으로 표시.
  const eqTypeOptions = useMemo(
    () =>
      eqTypeLookup.map((o) => ({
        value: o.name,
        label: o.name,
        code: o.code,
        name: o.name,
      })),
    [eqTypeLookup],
  );
  const eqLocOptions = useMemo(
    () =>
      eqLocLookup.map((o) => ({
        value: o.name,
        label: o.name,
        code: o.code,
        name: o.name,
      })),
    [eqLocLookup],
  );
  const eqLocCodeByName = useMemo(
    () => new Map(eqLocLookup.map((it) => [it.name, it.code])),
    [eqLocLookup],
  );

  /**
   * 콤보는 코드명(eqTpNm · eqLocNm)만 넣는다 — 짝이 되는 코드를 채운다. 그리드 행에
   * 반영하는 onRowUpdating 과, 표의 수정을 합쳐 저장할 행을 만드는 `저장` 이 함께 쓴다
   */
  const fillComboCodes = useCallback(
    (data: Partial<EquipmentCode>) => {
      if (data.eqTpCd !== undefined) {
        const code = String(data.eqTpCd ?? "").trim();
        data.eqTpNm = eqTypeNameByCode.get(code) ?? code;
      }
      if (data.eqTpNm !== undefined) {
        const name = String(data.eqTpNm ?? "").trim();
        data.eqTpCd = eqTypeCodeByName.get(name) ?? "";
      }
      if (data.eqLocCd !== undefined) {
        const code = String(data.eqLocCd ?? "").trim();
        data.eqLocNm = eqLocNameByCode.get(code) ?? "";
      }
      if (data.eqLocNm !== undefined) {
        const name = String(data.eqLocNm ?? "").trim();
        data.eqLocCd = eqLocCodeByName.get(name) ?? "";
      }
      return data;
    },
    [eqTypeNameByCode, eqTypeCodeByName, eqLocNameByCode, eqLocCodeByName],
  );

  /**
   * `저장` 이 고르는 행(비어 있는 필수 칸 · 서버가 거절한 행). 이 선택에서는 다른 행의
   * 미저장 수정을 지우지 않는다 — 저장된 행을 고치던 중에 새 행의 빈 칸으로 옮겨지면
   * 그 수정이 사라졌다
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
   * 표의 모든 수정을 지워, 새 행에 친 값이 사라졌다 (검수5 2026-11-20 2번)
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
    void eqTypeCodeQuery.refetch();
    void eqLocCodeQuery.refetch();
    // 새 행은 몇 개든 넣는다. 저장된 행을 고치던 중이면 그 수정만 버리고(행을 옮길 때와
    // 같다), 새 행에 친 값은 남긴다 — 예전에는 새 행을 하나만 두고 `추가` 때 표의 모든
    // 수정을 지웠다 (검수5 2026-11-20 2번)
    const leaving = selectedKeyRef.current;
    if (!isNewKey(leaving)) dropRowChanges(leaving);
    setShowRequiredErrors(false);

    const key = new Guid().toString();
    setSourceRows((prev) => [...prev, newEquipmentDraftRow(key, nextRn(prev))]);
    setEditRowKey(key);
    setSelectedRowKeys([key]);
    selectedKeyRef.current = key;
    // 목록 맨 아래에 붙으므로 그 행까지 내려가 첫 입력 칸(설비유형)을 연다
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

  // native toast 대신 Figma 스타일 ConfirmPopup 으로 오류 표시
  const showError = (msg: string) => {
    setPopupMsg(msg);
    setPopupType("error");
  };

  /**
   * `저장` — 모든 새 행(각각 POST)과 고친 저장된 행(PUT)을 보낸다. 예전에는 고른 행 하나만
   * 보내고 새 행도 하나만 둘 수 있었다 (검수5 2026-11-20 2번)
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
        data?: Partial<EquipmentCode>;
      }>
    ).filter((change) => change.type === "update" && change.key != null);
    const changeByKey = new Map(
      changes.map((change) => [String(change.key), change.data ?? {}]),
    );
    const withChanges = (row: EquipmentCode): EquipmentCode => ({
      ...row,
      ...fillComboCodes({ ...(changeByKey.get(row.id) ?? {}) }),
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
      showError(`[${requiredError.caption}]을 입력해주세요.`);
      selectKeepingChanges(row.id);
      setEditRowKey(row.id);
      // 팝업을 닫으면 비어 있던 칸에 커서가 간다
      focusRow(row.id, { edit: requiredError.field });
      return;
    }

    const selectedBefore = selectedKey != null ? String(selectedKey) : null;
    /** 고른 행이 새 행이었으면 저장 뒤 서버 키(설비코드)로 다시 고른다 */
    let selectedAfter = selectedBefore;
    /** 지금 보내고 있는 행 — 서버가 거절하면 어느 행인지 알려 준다 */
    let sending: EquipmentCode | null = null;
    try {
      for (const row of [...newRows, ...editedRows]) {
        sending = row;
        await saveMutation.mutateAsync(row);
        // 들어간 행의 수정은 표에서 지우고, 새 행은 그 자리에서 저장된 행(키 = 설비코드)으로
        // 바꾼다 — 재조회가 같은 키의 서버 행으로 갈아 끼우고, 뒤의 행이 거절돼도 다음
        // 저장 때 다시 보내지 않는다. 재조회 전에도 행이 보여 선택 · 스크롤이 유지된다
        dropRowChanges(row.id);
        const prevId = row.id;
        const saved: EquipmentCode = row.isNew
          ? { ...row, id: String(row.prodEqNo ?? "").trim() || prevId, isNew: false }
          : row;
        setSourceRows((prev) => prev.map((r) => (r.id === prevId ? saved : r)));
        if (prevId === selectedBefore) selectedAfter = saved.id;
      }
    } catch (error) {
      // 앞의 행은 저장됐고, 거절된 행과 그 뒤의 새 행은 화면에 남는다
      const failed = sending as EquipmentCode | null;
      const reason = extractApiErrorMessage(error, "저장에 실패했습니다.");
      const code = String(failed?.prodEqNo ?? "").trim();
      showError(code ? `${reason} [${code}]` : reason);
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

  // 삭제 결과(완료/오류) 팝업은 이 핸들러가 직접 설정한다.
  const handleDelete = async () => {
    if (selectedRowKeys.length === 0) {
      showError("삭제할 행을 선택해주세요.");
      return;
    }
    const key = String(selectedRowKeys[0]);
    const grid = gridRef.current?.instance();
    const visible = grid?.getVisibleRows() ?? [];
    const row =
      (visible.find((r) => String(r.key) === key)?.data as
        EquipmentCode | undefined) ??
      sourceRows.find((r) => r.id === key) ??
      rows.find((r) => r.id === key);
    if (!row) {
      showError("선택한 행을 찾을 수 없습니다.");
      return;
    }

    try {
      if (row.isNew) {
        // 표에 쌓인 그 행의 수정도 함께 지운다 — 없는 행의 수정이 남으면 저장 때 걸린다
        dropRowChanges(key);
        setSourceRows((prev) => prev.filter((item) => item.id !== key));
      } else {
        const prodEqNo = String(row.prodEqNo ?? "").trim();
        if (!prodEqNo) {
          showError("설비코드가 없어 삭제할 수 없습니다.");
          return;
        }
        await deleteMutation.mutateAsync(prodEqNo);
        setSourceRows((prev) => prev.filter((item) => item.id !== key));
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

  // VER.3: 추가/삭제/저장 버튼을 공통 리본으로 이전 (핸들러는 이 화면에 유지)
  useRegisterRibbon([
    { key: "add", onClick: handleAdd },
    { key: "delete", onClick: handleDeleteClick, disabled: isDeleteDisabled },
    // 인쇄 — 리본 인쇄는 화면 전체 ([1101]·[1102]·[1105] 와 같은 자리, 2026-10-14)
    { key: "print", onClick: () => window.print() },
    {
      key: "save",
      onClick: () => void handleSaveEditData(),
      disabled: isSaveDisabled,
    },
  ]);

  return (
    <div className="equipment-code__table-wrapper panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      <PanelHeader
        // VER.3 목록 머리글 — 화면 이름 + 목록 ([1105] 공정코드 목록과 같게, 2026-10-14)
        title="설비코드 목록"
        count={
          listQuery.isLoading && sourceRows.length === 0
            ? "…"
            : sourceRows.length
        }
      />
      {listQuery.isError && (
        <p className="equipment-code__table-error" role="alert">
          목록을 불러오지 못했습니다.
        </p>
      )}
      <div className="equipment-code__table-scroll">
        <DataGrid
          className="equipment-code__table"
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
            if (selectedKeyRef.current !== key) return;
            setEditRowKey(key);
          }}
          onRowPrepared={(e) => {
            if (e.rowType !== "data") return;
            const data = e.data as EquipmentCode | undefined;
            e.rowElement.classList.toggle(
              "equipment-code__row--new",
              Boolean(data?.isNew),
            );
          }}
          onCellPrepared={(e) => {
            onImmutableCellPrepared(e);
            if (e.rowType !== "data" || !e.data || !e.column.dataField) {
              return;
            }
            const row = e.data as EquipmentCode;
            const field = e.column.dataField as keyof EquipmentCode;
            const value = row[field];
            e.cellElement.classList.toggle(
              "cell-state--edited",
              editedCells.has(`${row.id}:${String(field)}`),
            );
            e.cellElement.classList.toggle(
              "cell-state--required-error",
              showRequiredErrors &&
                EQUIPMENT_REQUIRED_FIELDS.has(field) &&
                String(value ?? "").trim() === "",
            );
          }}
          onEditingStart={(e) => {
            const data = e.data as EquipmentCode | undefined;
            if (!data) return;
            const field = e.column?.dataField as string | undefined;
            if (field === "prodEqNo" && !data.isNew) {
              e.cancel = true;
            }
          }}
          onRowUpdating={(e) => {
            // 그리드가 수정을 행에 반영할 때도 코드명에 짝이 되는 코드를 e.newData 에 직접
            // 채운다 — 사본에만 채우면 그리드 행에는 옛 코드가 남는다 (#714)
            const newData = e.newData as Partial<EquipmentCode>;
            fillComboCodes(newData);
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
          <LoadPanel enabled showIndicator showPane />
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
          {/* 열 너비 — 구버전 시안 4555:42286: 순번 70 · 적정인원 100 · 나머지 136.2, 비고는 남은 폭.
              순번 · 설비유형 · 설비코드는 틀고정하지 않는다 — 가로 스크롤 때 다른 칸이 고정된 칸
              밑으로 들어가 글자가 잘려 보였다 (11-16 검수 19번 "열고정 풀어야") */}
          <Column
            dataField="rn"
            caption="순번"
            width={70}
            alignment="center"
            allowEditing={false}
          />
          <Column
            dataField="eqTpNm"
            // VER.3 표기 — 띄어쓰기 없이 ([1101] 결정과 같게)
            caption="설비유형"
            alignment="center"
            width={136.2}
            // A안 편집: 코드/코드명 헤더 드롭다운 (셀에는 코드명 저장)
            editCellRender={(cell) => (
              <CodeSelectBox
                data={eqTypeOptions}
                value={String(cell.value ?? "")}
                onChange={(v) => {
                  cell.setValue(v);
                  // 값을 고르면 편집을 닫는다 — 닫지 않으면 셀 편집기가
                  // 다시 그려지면서 autoOpen 이 목록을 또 펼친다.
                  cell.component.closeEditCell();
                }}
                autoOpen
                loading={eqTypeCodeQuery.isLoading}
              />
            )}
          />
          <Column
            dataField="prodEqNo"
            caption="설비코드"
            alignment="center"
            width={136.2}
            headerCellRender={() => requiredHeader("설비코드")}
          />
          <Column
            dataField="eqNm"
            caption="설비명"
            alignment="left"
            width={136.2}
            cssClass="equipment-code__col-eq-nm"
            headerCellRender={() => requiredHeader("설비명")}
          />
          <Column
            dataField="eqSzNm"
            caption="규격"
            alignment="center"
            width={136.2}
            headerCellRender={() => requiredHeader("규격")}
          cellRender={({ value }) => (
            <div className="custom-table-cell left">{value}</div>
          )}
          />
          <Column
            dataField="eqMkrNm"
            caption="제작사"
            alignment="center"
            width={136.2}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="eqPurAmt"
            caption="구입가"
            width={136.2}
            // 금액 공통 규칙(쉼표, 칸 안 오른쪽) — 예전 cellRender 가 format 을 건너뛰어
            // 85000000 처럼 쉼표 없이 보였다. 구버전 시안도 1,000,000,000 (2026-10-14)
            {...numberColumn("amount")}
          />
          <Column
            dataField="eqPurYrmon"
            caption="구입년월"
            alignment="center"
            width={136.2}
            editorOptions={{ maxLength: 6 }}
            headerCellRender={() => requiredHeader("구입년월")}
            setCellValue={(rowData: EquipmentCode, value: unknown) => {
              rowData.eqPurYrmon = sanitizeYearMonthValue(value);
            }}
          />
          <Column
            dataField="inspDt"
            caption="점검일자"
            width={136.2}
            dataType="date"
            format="yyyy-MM-dd"
            editorOptions={{ displayFormat: "yyyy-MM-dd" }}
            alignment="center"
            headerCellRender={() => requiredHeader("점검일자")}
          />
          <Column
            dataField="mnMtrCsmCtnt"
            caption="Speed(EA/hr)"
            alignment="center"
            width={136.2}
          />
          <Column
            dataField="ballStarAreaCtnt"
            caption="적정인원"
            alignment="center"
            width={100}
            headerCellRender={() => requiredHeader("적정인원")}
          />
          <Column
            dataField="eqLocNm"
            caption="작업장"
            alignment="center"
            width={136.2}
            // A안 편집: 코드/코드명 헤더 드롭다운 (셀에는 코드명 저장)
            editCellRender={(cell) => (
              <CodeSelectBox
                data={eqLocOptions}
                value={String(cell.value ?? "")}
                onChange={(v) => {
                  cell.setValue(v);
                  // 값을 고르면 편집을 닫는다 — 닫지 않으면 셀 편집기가
                  // 다시 그려지면서 autoOpen 이 목록을 또 펼친다.
                  cell.component.closeEditCell();
                }}
                autoOpen
                loading={eqLocCodeQuery.isLoading}
              />
            )}
          />
          <Column
            dataField="eqDesc"
            caption="비고"
            alignment="left"
            // 남은 폭을 쓰되 150 아래로는 줄지 않는다 — 폭이 없으면 가로 스크롤이 생기는 순간
            // (다른 칸의 합 1532 가 목록보다 넓을 때 — 1512 화면에서도) 0 이 되어 칸이 통째로
            // 사라졌다 (11-16 검수 19번 "가로 스크롤시에 비고 사라짐")
            minWidth={150}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
        </DataGrid>
      </div>
      <EquipmentCodePopupInitializer
        type={popupType}
        changeType={setPopupType}
        onDelete={handleDelete}
        message={popupMsg}
      />
    </div>
  );
};
