import {
  DataGrid,
  Column,
  Editing,
  Paging,
  Scrolling,
} from "devextreme-react/data-grid";
import type { CellPreparedEvent } from "devextreme/ui/data_grid";
import { toast } from "sonner";
import { X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { ConfirmPopup, PanelHeader, SelectPrompt } from "@/shared";
import { DownloadLine16Icon } from "@/shared/assets/images/icons";
import { useExportAsDocs } from "@/features/export-docs";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import { useAuthStore } from "@/entities/auth";
import { toSysUserNames, useSysUserList } from "@/entities/sys-user";
import {
  DwgSaveError,
  downloadBase64File,
  fileToBase64,
  useDeleteDwgHistory,
  useDwgHistory,
  useSaveDwgHistory,
  type DwgHistoryCreate,
  type DwgHistoryItem,
  type DwgHistoryUpdate,
  type DwgKind,
} from "@/entities/dwg";
import "./styles.scss";

/** 리본에 올리는 동작 묶음 — 화면이 자기 리본 스토어에 넣는다 */
export type DrawingHistoryHandlers = {
  add: () => void;
  remove: () => void;
  save: () => void;
  isDirty: boolean;
  canRemove: boolean;
};

/** 이력 한 줄 — 저장된 줄은 이력 순번이 키, 새 줄은 화면에서 만든 키 */
type DrawingRow = {
  key: string;
  seq: number | null;
  isNew: boolean;
  registryDate: string;
  registrantId: string;
  name: string;
  note: string;
  fileName: string;
  /** 파일 내용 — 표준 Base64 (서버가 준 것 또는 새로 고른 것) */
  fileBase64: string;
  /** 새로 고른 파일 — 저장 때 보낸다 */
  fileChanged: boolean;
};

const toRow = (item: DwgHistoryItem, index: number): DrawingRow => ({
  key: `seq:${item.seq ?? index}`,
  seq: item.seq,
  isNew: false,
  registryDate: item.createdAt.slice(0, 10),
  registrantId: item.createdBy,
  name: item.name,
  note: item.note,
  fileName: item.fileName,
  fileBase64: item.fileBase64,
  fileChanged: false,
});

/**
 * 입력하는 즉시 그리드에 넣는다 — 저장된 줄을 고치는 동안에도 `저장` 이 켜지게
 * ([1400] 계획생산 작업지시의 EnableImmediatePosting 과 같다)
 */
const IMMEDIATE = { valueChangeEvent: "input" } as const;

const copyRows = (rows: DrawingRow[]) => rows.map((row) => ({ ...row }));

/**
 * 다시 받은 이력에 화면의 저장하지 못한 줄을 얹는다 — 저장이 도중에 실패했거나 저장된 줄을
 * 지운 뒤에 쓴다 (지운 줄은 받은 이력에 없어 저절로 빠진다).
 * 저장된 줄(`savedKeys`)은 서버 값 그대로, 저장하지 못한 줄의 고친 칸은 그 줄에 다시 넣고,
 * 저장하지 못한 새 줄은 맨 아래에 그대로 둔다. 고친 칸은 앞서 받은 이력(`previous`)과 견준다
 */
const keepUnsaved = (
  server: DrawingRow[],
  previous: DrawingRow[],
  local: DrawingRow[],
  savedKeys: Set<string>,
) => {
  const before = new Map(previous.map((row) => [row.key, row]));
  const pending = local.filter((row) => !savedKeys.has(row.key));
  const mine = new Map(pending.filter((row) => !row.isNew).map((row) => [row.key, row]));
  return [
    ...server.map((row) => {
      const edited = mine.get(row.key);
      const old = before.get(row.key);
      if (!edited || !old) return { ...row };
      return {
        ...row,
        ...(edited.name !== old.name ? { name: edited.name } : {}),
        ...(edited.note !== old.note ? { note: edited.note } : {}),
        ...(edited.fileChanged
          ? { fileName: edited.fileName, fileBase64: edited.fileBase64, fileChanged: true }
          : {}),
      };
    }),
    ...pending.filter((row) => row.isNew).map((row) => ({ ...row })),
  ];
};

const renderLeftCell = ({ value }: { value?: string }) => (
  <div className="custom-table-cell left">{value}</div>
);
const renderRequiredHeader = ({ column }: { column: { caption?: string } }) => (
  <div className="header-custom-title">
    <span>{column.caption}</span>
    <span className="required-badge">*</span>
  </div>
);
/** 순번은 화면 순서 */
const renderTurnCell = ({ rowIndex }: { rowIndex: number }) => <span>{rowIndex + 1}</span>;
const download = (row: DrawingRow) => {
  if (row.fileBase64) downloadBase64File(row.fileBase64, row.fileName);
};

type DrawingHistoryPanelProps = {
  kind: DwgKind;
  /** 위 목록에서 고른 키(설비번호 · 품번 · 금형번호) — 없으면 안내 문구 */
  owner: string | null;
  title: string;
  /** 이름 칸 제목 (설비도면명 · 도면명 · 작업표준서명 · 금형도면명) */
  nameCaption: string;
  /** 이름이 필수인 종류(품목도면 · 금형도면)만 — 비었을 때 띄우는 문구 */
  nameRequiredText?: string;
  selectPromptText: string;
  /** `설명` 칸 — [1802] 시안의 두 이력 표에는 없다 (6100:54500) */
  showNote?: boolean;
  /** 패널 뿌리에 더 붙일 클래스 */
  className?: string;
  /** 디테일이 둘인 화면에서 지금 고른 디테일인지 — 테두리로 표시한다 */
  active?: boolean;
  /** 패널을 누르면 — 디테일이 둘인 화면이 리본 대상으로 삼는다 */
  onActivate?: () => void;
  /** 리본 동작을 올린다. 바뀌지 않는 함수(스토어 setter)를 넘긴다 */
  onRibbonChange: (handlers: DrawingHistoryHandlers | null) => void;
};

/**
 * 도면 이력 표 — [1803] 설비도면 · [1802] 제품도면 · 작업표준서 · 금형도면이 함께 쓴다
 * (`/dwg/*`, 경식님 2026-10-23 노션 답변). 리본 `행추가` 로 줄을 넣고 파일을 올린 뒤
 * `저장` 하면 등록 · 수정을 함께 보낸다. `행삭제` 는 새 줄이면 화면에서만, 저장된 줄이면
 * 확인 뒤 서버에서 지운다.
 */
export const DrawingHistoryPanel = ({
  kind,
  owner,
  title,
  nameCaption,
  nameRequiredText,
  selectPromptText,
  showNote = true,
  className,
  active = false,
  onActivate,
  onRibbonChange,
}: DrawingHistoryPanelProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const listQuery = useDwgHistory(kind, owner);
  const saveMutation = useSaveDwgHistory(kind);
  const deleteMutation = useDeleteDwgHistory(kind);
  const usersQuery = useSysUserList();
  const names = useMemo(() => toSysUserNames(usersQuery.data), [usersQuery.data]);
  const loginUsrId = useAuthStore((s) => s.user?.usrId) ?? "";
  const nameRequired = Boolean(nameRequiredText);

  const serverRows = useMemo(
    () => (listQuery.data ?? []).map(toRow),
    [listQuery.data],
  );
  const originals = useMemo(
    () => new Map(serverRows.map((row) => [row.key, row])),
    [serverRows],
  );

  // 받은 이력에서 시작한다 — 이미 받아 둔 항목으로 다시 그려질 때 빈 표로 남지 않게.
  // 그리드에는 사본을 준다: 칸 편집이 끝나면 DevExtreme 가 행 객체를 직접 고쳐, 같은 객체면
  // 비교 기준(originals)까지 바뀌어 고친 줄이 저장되지 않았다 ([1700] 수입검사와 같은 함정)
  const [rows, setRows] = useState<DrawingRow[]>(() => copyRows(serverRows));
  // 칸을 고치면 올리는 번호. 그리드는 고친 값을 `rows` 의 그 행 객체에 바로 써 넣는다 — 배열은
  // 그대로 두고 이 번호만 올려 다시 렌더한다 (`저장` 이 켜지게). 예전에는 그때 `rows` 를 새
  // 배열로 바꿔 그리드가 목록을 처음부터 다시 실었고, Tab 으로 방금 연 다음 칸의 편집기가
  // 다시 만들어지며 커서를 잃었다 ([1003] 시스템분류코드 대분류와 같은 처리)
  const [, bumpRowsVersion] = useReducer((n: number) => n + 1, 0);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [showRequiredErrors, setShowRequiredErrors] = useState(false);
  const [alertText, setAlertText] = useState<string | null>(null);
  const [isDeleteAskOpen, setIsDeleteAskOpen] = useState(false);
  const newCountRef = useRef(0);

  // 받은 이력이 바뀌면(다른 항목 · 저장 뒤 다시 받기) 화면 편집을 그 값으로 되돌린다
  const [rowsFor, setRowsFor] = useState(serverRows);
  // 다음에 받는 이력에는 저장하지 못한 줄을 남긴다 — `savedKeys` 는 그사이 서버에 들어간 줄.
  // 저장이 도중에 실패했을 때와 저장된 줄을 지웠을 때 쓴다. 예전에는 다시 받은 이력으로 화면을
  // 통째로 바꿔, 저장하지 못한 줄(새 줄 · 고친 칸)이 입력한 내용과 함께 사라졌다
  const [keepOnReload, setKeepOnReload] = useState<{
    owner: string;
    savedKeys: Set<string>;
  } | null>(null);

  const isChanged = useCallback(
    (row: DrawingRow) => {
      if (row.isNew) return true;
      const original = originals.get(row.key);
      return (
        row.fileChanged ||
        row.name !== (original?.name ?? "") ||
        row.note !== (original?.note ?? "")
      );
    },
    [originals],
  );
  // 열린 칸에서 고치는 중인 값 — 칸을 닫기 전에는 rows 에 들어가지 않는다
  const [hasGridChanges, setHasGridChanges] = useState(false);
  if (rowsFor !== serverRows) {
    setRowsFor(serverRows);
    setRows(
      keepOnReload && keepOnReload.owner === owner
        ? keepUnsaved(serverRows, rowsFor, rows, keepOnReload.savedKeys)
        : copyRows(serverRows),
    );
    setKeepOnReload(null);
    setSelectedKey(null);
    setShowRequiredErrors(false);
    setHasGridChanges(false);
  }
  const isDirty = rows.some(isChanged) || hasGridChanges;
  useUnsavedChangesRegistration(isDirty);

  const { focusRow, onContentReady } = useGridRowFocus(gridRef);

  const handleAdd = () => {
    if (!owner) return;
    // 새 줄은 몇 개든 넣는다 — 파일이 빠진 줄은 `저장` 때 한꺼번에 알린다
    // (2026-11-19 요청: 모든 메뉴의 `행추가` 는 여러 줄을 넣을 수 있게)
    newCountRef.current += 1;
    const key = `new:${newCountRef.current}`;
    setRows((prev) => [
      ...prev,
      {
        key,
        seq: null,
        isNew: true,
        registryDate: "",
        registrantId: loginUsrId,
        name: "",
        note: "",
        fileName: "",
        fileBase64: "",
        fileChanged: false,
      },
    ]);
    setSelectedKey(key);
    // 맨 아래에 붙은 새 행으로 내려가 이름 칸을 연다 — 등록일자는 저장할 때 서버가 채운다
    focusRow(key, { select: false, edit: "name" });
    setShowRequiredErrors(false);
  };

  const selectedRow = rows.find((row) => row.key === selectedKey) ?? null;

  const handleRemove = () => {
    if (!selectedRow) return;
    if (selectedRow.isNew) {
      setRows((prev) => prev.filter((row) => row.key !== selectedRow.key));
      setSelectedKey(null);
      // 리본을 누르는 사이 열린 칸은 이미 닫혀 rows 에 들어가 있다 — 남은 변경은 rows 로만
      // 판단한다. 그대로 두면 지운 새 줄 때문에 화면을 떠날 때 저장 안내가 떴다
      setHasGridChanges(false);
      return;
    }
    setIsDeleteAskOpen(true);
  };

  const confirmDelete = () => {
    setIsDeleteAskOpen(false);
    if (!owner || !selectedRow || selectedRow.seq == null) return;
    setKeepOnReload(null);
    deleteMutation.mutate(
      { owner, seq: selectedRow.seq },
      {
        onSuccess: () => {
          // 지운 줄만 빠지고, 다른 줄에 저장하지 않은 내용(새 줄 · 고친 칸)은 남는다
          setKeepOnReload({ owner, savedKeys: new Set() });
          toast.success("삭제되었습니다.");
        },
        onError: (error) =>
          toast.error(error instanceof Error ? error.message : "삭제하지 못했습니다."),
      },
    );
  };

  const save = () => {
    if (!owner || saveMutation.isPending) return;
    const newRows = rows.filter((row) => row.isNew);
    if (nameRequired && newRows.some((row) => !row.name.trim())) {
      setShowRequiredErrors(true);
      setAlertText(nameRequiredText ?? null);
      return;
    }
    if (newRows.some((row) => !row.fileBase64)) {
      setShowRequiredErrors(true);
      setAlertText("문서를 업로드해 주세요.");
      return;
    }
    const creates: DwgHistoryCreate[] = newRows.map((row) => ({
      name: row.name,
      note: row.note,
      fileName: row.fileName,
      fileBase64: row.fileBase64,
    }));
    // 수정은 바뀐 칸만 — 생략한 칸은 서버가 그대로 두고, null 은 422
    const updates: DwgHistoryUpdate[] = [];
    rows.forEach((row) => {
      if (row.isNew || row.seq == null || !isChanged(row)) return;
      const original = originals.get(row.key);
      const patch: DwgHistoryUpdate = { seq: row.seq };
      if (row.name !== (original?.name ?? "")) patch.name = row.name;
      if (row.note !== (original?.note ?? "")) patch.note = row.note;
      if (row.fileChanged) {
        patch.fileBase64 = row.fileBase64;
        patch.fileName = row.fileName;
      }
      updates.push(patch);
    });
    if (creates.length === 0 && updates.length === 0) return;
    setKeepOnReload(null);
    saveMutation.mutate(
      { owner, creates, updates },
      {
        onSuccess: () => {
          setShowRequiredErrors(false);
          setAlertText("저장되었습니다.");
        },
        onError: (error) => {
          const message = error instanceof Error ? error.message : "저장하지 못했습니다.";
          if (!(error instanceof DwgSaveError)) {
            toast.error(message);
            return;
          }
          // 실패한 줄 앞까지는 저장됐다 — 그 줄은 다시 받은 이력에서 오고, 나머지는 화면에 남긴다
          const savedSeqs = new Set(error.savedUpdateSeqs);
          const savedKeys = new Set([
            ...newRows.slice(0, error.savedCreates).map((row) => row.key),
            ...rows
              .filter((row) => row.seq != null && savedSeqs.has(row.seq))
              .map((row) => row.key),
          ]);
          setKeepOnReload({ owner, savedKeys });
          const total = creates.length + updates.length;
          toast.error(
            savedKeys.size > 0
              ? `${total}건 중 ${savedKeys.size}건만 저장되었습니다. 저장하지 못한 줄은 그대로 두었습니다. (${message})`
              : message,
          );
        },
      },
    );
  };

  // `저장` — 열린 칸의 입력부터 그리드에 넣고, 그 값이 상태에 들어간 다음 렌더에서
  // 저장한다 ([1700] 수입검사와 같은 처리 — Enter 없이 바로 저장)
  const [saveRequest, setSaveRequest] = useState(0);
  const requestSave = async () => {
    const grid = gridRef.current?.instance();
    const focused = document.activeElement;
    if (grid && focused instanceof HTMLElement && grid.element().contains(focused)) {
      focused.blur();
    }
    if (grid?.hasEditData()) await grid.saveEditData();
    setSaveRequest((n) => n + 1);
  };
  const saveLatest = useEffectEvent(save);
  useEffect(() => {
    if (saveRequest > 0) saveLatest();
  }, [saveRequest]);

  const handleFilePick = useCallback(async (key: string, file: File | undefined) => {
    if (!file) return;
    const base64 = await fileToBase64(file);
    setRows((prev) =>
      prev.map((row) =>
        row.key === key
          ? { ...row, fileName: file.name, fileBase64: base64, fileChanged: true }
          : row,
      ),
    );
    setShowRequiredErrors(false);
  }, []);
  const clearPendingFile = useCallback((key: string) => {
    setRows((prev) =>
      prev.map((row) =>
        row.key === key
          ? { ...row, fileName: "", fileBase64: "", fileChanged: false }
          : row,
      ),
    );
  }, []);

  // 칸 그리기 · 셀 준비는 렌더마다 새로 만들지 않는다 — 바뀌면 DevExtreme 가 표를 다시 그린다
  const renderRegistrant = useCallback(
    ({ data }: { data: DrawingRow }) => (
      <span>{names.users.get(data.registrantId) ?? data.registrantId}</span>
    ),
    [names],
  );
  const fileInputId = useCallback((key: string) => `dwg-${kind}-file-${key}`, [kind]);
  const renderFileCell = useCallback(
    ({ data }: { data: DrawingRow }) =>
      !data.fileName ? (
        <>
          <input
            type="file"
            style={{ display: "none" }}
            id={fileInputId(data.key)}
            onChange={(e) => {
              void handleFilePick(data.key, e.target.files?.[0]);
              // 같은 파일을 다시 골라도 onChange 가 오도록 비운다
              e.target.value = "";
            }}
          />
          {/* 시안 6100:54520 — 칸 가운데 `업로드` 글자 (Medium 12 #B4B5B9) */}
          <button
            type="button"
            className="drawing-history__upload"
            onClick={() =>
              (document.getElementById(fileInputId(data.key)) as HTMLInputElement | null)?.click()
            }
          >
            업로드
          </button>
        </>
      ) : (
        // 시안 6100:54513 — 저장된 파일명은 밑줄 (Regular 14 #111), 누르면 받기
        <div className="drawing-history__file">
          <span
            className={`drawing-history__file-name${data.fileChanged ? "" : " is-saved"}`}
            title={data.fileName}
            onClick={() => download(data)}
          >
            {data.fileName}
          </span>
          {data.fileChanged && (
            <X
              size={12}
              style={{ flexShrink: 0, cursor: "pointer" }}
              color="#B4B5B9"
              onClick={() => clearPendingFile(data.key)}
            />
          )}
        </div>
      ),
    [fileInputId, handleFilePick, clearPendingFile],
  );
  const renderDownload = useCallback(
    ({ data }: { data: DrawingRow }) => {
      const isActive = Boolean(data.fileBase64);
      // 시안 6100:54514 — 다운로드 16 (선 #666). 파일이 없으면 흐리게
      return (
        <DownloadLine16Icon
          className={`drawing-history__download${isActive ? " is-active" : ""}`}
          onClick={() => isActive && download(data)}
        />
      );
    },
    [],
  );
  const handleCellPrepared = useCallback(
    (e: CellPreparedEvent<DrawingRow>) => {
      if (e.rowType !== "data" || !e.data || !e.column.dataField) return;
      const row = e.data;
      const field = e.column.dataField;
      const original = originals.get(row.key);
      const edited =
        !row.isNew &&
        ((field === "name" && row.name !== (original?.name ?? "")) ||
          (field === "note" && row.note !== (original?.note ?? "")) ||
          (field === "fileName" && row.fileChanged));
      const missing =
        showRequiredErrors &&
        row.isNew &&
        ((field === "fileName" && !row.fileBase64) ||
          (nameRequired && field === "name" && !row.name.trim()));
      e.cellElement.classList.toggle("cell-state--edited", edited);
      e.cellElement.classList.toggle("cell-state--required-error", missing);
    },
    [originals, showRequiredErrors, nameRequired],
  );

  // VER.3: 추가/저장을 공통 리본으로 이전 — 핸들러는 이 패널에 유지하고
  // 화면의 스토어 버스로 올린다. 매 렌더마다 최신 핸들러를 반영한다.
  useEffect(() => {
    onRibbonChange({
      add: handleAdd,
      remove: handleRemove,
      save: () => void requestSave(),
      isDirty: isDirty && !saveMutation.isPending,
      canRemove: Boolean(selectedRow) && !deleteMutation.isPending,
    });
  });
  useEffect(() => () => onRibbonChange(null), [onRibbonChange]);

  return (
    <div
      className={["drawing-history panel", className, active && "is-active"]
        .filter(Boolean)
        .join(" ")}
      onMouseDown={onActivate}
    >
      {/* 리스트 헤더 — 디테일 리스트: 제목 | 전체 N건 + 검색 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      <PanelHeader title={title} count={rows.length} onSearch={() => {}} />
      {!owner ? (
        <SelectPrompt text={selectPromptText} />
      ) : (
        <div className="drawing-history__scroll">
          <DataGrid
            className="drawing-history__grid"
            height="100%"
            dataSource={rows}
            keyExpr="key"
            onContentReady={onContentReady}
            showBorders
            showColumnHeaders
            showColumnLines
            allowColumnResizing
            showRowLines
            ref={gridRef}
            onRowClick={(e) => {
              if (e.rowType === "data" && e.key != null) setSelectedKey(String(e.key));
            }}
            onEditingStart={(e) => {
              if (e.key != null) setSelectedKey(String(e.key));
            }}
            onRowUpdated={bumpRowsVersion}
            onCellPrepared={handleCellPrepared}
            onOptionChanged={(e: { fullName?: string; value?: unknown }) => {
              if (e.fullName !== "editing.changes") return;
              // 켜기만 한다 — 칸이 닫히며 changes 가 비는 순간 rows 에는 아직 값이 없어,
              // 끄면 `저장` 이 잠깐 꺼져 그 클릭이 먹히지 않았다. 다시 받을 때 끈다
              if (Array.isArray(e.value) && e.value.length > 0) setHasGridChanges(true);
            }}
            onContextMenuPreparing={handleContextMenuPreparing}
          >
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
            />
            {/* 칸 폭 — VER.3 시안 [1802] 6100:54500:
                순번 60 · 등록일자 120 · 등록자 120 · 다운로드 60, 나머지는 나눠 쓴다 */}
            <Column
              caption="순번"
              alignment="center"
              width={60}
              allowEditing={false}
              cellRender={renderTurnCell}
            />
            <Column
              caption="등록일자"
              dataField="registryDate"
              alignment="center"
              width={120}
              allowEditing={false}
            />
            <Column
              caption="등록자"
              dataField="registrantId"
              alignment="center"
              width={120}
              allowEditing={false}
              cellRender={renderRegistrant}
            />
            <Column
              caption={nameCaption}
              dataField="name"
              alignment="center"
              headerCellRender={nameRequired ? renderRequiredHeader : undefined}
              cellRender={renderLeftCell}
              editorOptions={IMMEDIATE}
            />
            <Column
              caption="파일"
              dataField="fileName"
              alignment="center"
              allowEditing={false}
              headerCellRender={renderRequiredHeader}
              cellRender={renderFileCell}
            />
            <Column
              caption="다운로드"
              alignment="center"
              allowEditing={false}
              allowSorting={false}
              width={60}
              cssClass="drawing-history__col-download"
              cellRender={renderDownload}
            />
            {showNote && (
              <Column
                caption="설명"
                dataField="note"
                alignment="center"
                cellRender={renderLeftCell}
                editorOptions={IMMEDIATE}
              />
            )}
          </DataGrid>
        </div>
      )}

      <ConfirmPopup
        isOpen={alertText !== null}
        onCancel={() => setAlertText(null)}
        btnCount="single"
        okText="확인"
        onConfirm={() => setAlertText(null)}
        text={alertText ?? ""}
      />
      <ConfirmPopup
        isOpen={isDeleteAskOpen}
        onCancel={() => setIsDeleteAskOpen(false)}
        btnCount="double"
        cancelText="취소"
        okText="삭제"
        onConfirm={confirmDelete}
        text="선택한 도면을 삭제하시겠습니까?"
      />
    </div>
  );
};
