import { useCallback, useMemo, useRef, useState, type SetStateAction } from "react";
import { Popup } from "devextreme-react/popup";
import { X } from "lucide-react";
import { Button, ConfirmPopup } from "@/shared";
import {
  DataGrid,
  Column,
  Editing,
  LoadPanel,
  Scrolling,
  Selection,
  type DataGridRef,
} from "devextreme-react/data-grid";
import type { DataGridTypes } from "devextreme-react/data-grid";
import type { ManJbMaterialHistory } from "@/entities/man-jb";
import {
  useManJbMaterialHistory,
  useSaveManInaudMutation,
  type ManInaudSaveUpdateItem,
  type ManInaudSaveDeleteItem,
} from "@/entities/man-jb";
import { clearStaleSelection } from "@/shared/hooks/useGridRowFocus";
import type {
  InputMaterialHistoryModalProps,
  InputMaterialHistoryRow,
} from "./types";
import "./styles.scss";

const mapHistoryToRows = (
  list: ManJbMaterialHistory[],
): InputMaterialHistoryRow[] =>
  list.map((r, index) => ({
    ...r,
    rowKey: `${r.insrlNo}-${r.insrlSeq}-${r.itmCd}-${r.creDt}-${index}`,
    transactionDisplay: `${r.insrlNo} / ${r.insrlSeq}`,
  }));

type HistoryRowsDraft = {
  sourceRows: InputMaterialHistoryRow[];
  rows: InputMaterialHistoryRow[];
};

type CellRenderArgs = {
  value?: unknown;
};

const EMPTY_HISTORY_LIST: ManJbMaterialHistory[] = [];
const EMPTY_SELECTED_ROW_KEYS: string[] = [];

const getActiveRows = (
  draftRows: HistoryRowsDraft | null,
  sourceRows: InputMaterialHistoryRow[],
) => {
  if (draftRows && draftRows.sourceRows === sourceRows) {
    return draftRows.rows;
  }

  return sourceRows;
};

/** ISO datetime → date + time parts for two-line grid cell */
const formatCreDtDisplay = (iso: string): { date: string; time: string } => {
  if (!iso) return { date: "", time: "" };
  const normalized = iso.includes("T") ? iso.replace("T", " ") : iso;
  const main = normalized.slice(0, 19);
  const [date = "", time = ""] = main.split(" ");

  return { date, time: time || "" };
};

const renderCreDtCell = (iso: string) => {
  const { date, time } = formatCreDtDisplay(iso);

  return (
    <div className="input-material-history-modal__date-cell">
      <span>{date}</span>
      {time ? <span>{time}</span> : null}
    </div>
  );
};

const leftCell = (value: string) => (
  <div className="input-material-history-modal__cell input-material-history-modal__cell--left">
    {value}
  </div>
);

const rightCell = (value: number) => (
  <div className="input-material-history-modal__cell input-material-history-modal__cell--right">
    {value.toLocaleString()}
  </div>
);

const requiredHeader = (title: string) => (
  <div className="input-material-history-modal__required-header">
    <span>{title}</span>
    <span className="input-material-history-modal__required-star">*</span>
  </div>
);

const renderStringCell = ({ value }: CellRenderArgs) =>
  leftCell(String(value ?? ""));
const renderNumberCell = ({ value }: CellRenderArgs) =>
  rightCell(Number(value ?? 0));
const renderCreatedDateCell = ({ value }: CellRenderArgs) =>
  renderCreDtCell(String(value ?? ""));
const renderInputQtyHeader = () => requiredHeader("투입수량");
const renderInputDateHeader = () => requiredHeader("투입일자");
const renderNoteHeader = () => requiredHeader("비고");

/**
 * 편집을 닫으며 다시 그려진 행에 선택 색이 남으면 지운다 — 두 번 눌러 편집을 연 뒤 다른
 * 행을 누르면 선택 행이 여럿으로 보였다 (품목그룹관리와 같은 문제, 2026-12-03 점검)
 */
const handleContentReady = (e: DataGridTypes.ContentReadyEvent) =>
  clearStaleSelection(e.component);

export const InputMaterialHistoryModal = ({
  open,
  onClose,
  ordNo,
  rqstEmpeId,
  onConfirm,
}: InputMaterialHistoryModalProps) => {
  const hasOrdNo = Boolean(ordNo.trim());
  const {
    data,
    isFetching,
    isLoading,
  } = useManJbMaterialHistory({ ordNo }, { enabled: open && hasOrdNo });

  const historyList = data ?? EMPTY_HISTORY_LIST;
  const sourceRows = useMemo(
    () => mapHistoryToRows(historyList),
    [historyList],
  );
  const gridRef = useRef<DataGridRef>(null);
  const [draftRows, setDraftRows] = useState<HistoryRowsDraft | null>(null);
  const [selectedRowKey, setSelectedRowKey] = useState<string | null>(null);
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);
  const deletedInsrlsRef = useRef<ManInaudSaveDeleteItem[]>([]);
  const editedRowKeysRef = useRef<Set<string>>(new Set());
  // Stores the latest newData per rowKey synchronously so handleConfirmSave
  // can read edited values before React re-renders apply.
  const editedRowDataRef = useRef<Map<string, Partial<InputMaterialHistoryRow>>>(new Map());

  const rows = getActiveRows(draftRows, sourceRows);
  const effectiveSelectedRowKey =
    selectedRowKey && rows.some((row) => row.rowKey === selectedRowKey)
      ? selectedRowKey
      : null;
  const selectedRowKeys = useMemo(
    () =>
      effectiveSelectedRowKey
        ? [effectiveSelectedRowKey]
        : EMPTY_SELECTED_ROW_KEYS,
    [effectiveSelectedRowKey],
  );

  const setRows = (update: SetStateAction<InputMaterialHistoryRow[]>) => {
    setDraftRows((current) => {
      const currentRows = getActiveRows(current, sourceRows);
      const nextRows =
        typeof update === "function" ? update(currentRows) : update;

      return {
        sourceRows,
        rows: nextRows,
      };
    });
  };

  const { mutate: saveInaud } = useSaveManInaudMutation();

  const isGridLoading = open && hasOrdNo && (isLoading || isFetching);

  console.log("[InputMaterialHistoryModal] rqstEmpeId:", rqstEmpeId);

  const handleSelectionChanged = (e: DataGridTypes.SelectionChangedEvent) => {
    const key = e.selectedRowKeys?.[0];
    setSelectedRowKey(typeof key === "string" ? key : null);
  };

  const handleRowUpdating = useCallback(
    (e: DataGridTypes.RowUpdatingEvent<InputMaterialHistoryRow, string>) => {
      const rowKey = e.key;
      console.log("[handleRowUpdating] fired — rowKey:", rowKey, "newData:", e.newData);
      const prev = editedRowDataRef.current.get(rowKey) ?? {};
      editedRowDataRef.current.set(rowKey, { ...prev, ...e.newData });
      editedRowKeysRef.current.add(rowKey);
      setRows((prevRows) =>
        prevRows.map((r) => (r.rowKey === rowKey ? { ...r, ...e.newData } : r)),
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const handleDelete = () => {
    if (!effectiveSelectedRowKey) return;
    const row = rows.find((r) => r.rowKey === effectiveSelectedRowKey);
    if (row?.insrlNo) {
      deletedInsrlsRef.current = [
        ...deletedInsrlsRef.current,
        { insrlNo: row.insrlNo, insrlSeq: row.insrlSeq },
      ];
    }
    editedRowKeysRef.current.delete(effectiveSelectedRowKey);
    setRows((prev) =>
      prev.filter((r) => r.rowKey !== effectiveSelectedRowKey),
    );
    setSelectedRowKey(null);
  };

  const handleConfirmSave = () => {
    setShowSaveConfirm(false);
    // Flush pending batch edits → fires onRowUpdating synchronously per row
    // so editedRowKeysRef / editedRowDataRef are populated before we read them.
    gridRef.current?.instance().saveEditData();
    console.log("[handleConfirmSave] editedRowKeys:", [...editedRowKeysRef.current]);
    const updateList: ManInaudSaveUpdateItem[] = [...editedRowKeysRef.current].map(
      (rowKey) => {
        const baseRow = rows.find((r) => r.rowKey === rowKey);
        const edits = editedRowDataRef.current.get(rowKey) ?? {};
        const merged = { ...baseRow, ...edits } as InputMaterialHistoryRow;
        return {
          insrlNo: merged.insrlNo,
          insrlSeq: merged.insrlSeq,
          qty: merged.inaudQty,
          inaudRmk: merged.inaudRmk,
        };
      },
    );
    console.log("[handleConfirmSave] updateList:", updateList);
    const deleteList: ManInaudSaveDeleteItem[] = deletedInsrlsRef.current;
    const now = new Date();
    const inaudDt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    saveInaud(
      {
        coNo: "DI",
        areaCd: "001",
        ordTpCd: "IGF",
        rqstEmpeId,
        inaudDt,
        inaudOrgNo: "",
        insertList: [],
        updateList,
        deleteList,
      },
      {
        onSuccess: () => {
          onConfirm?.();
          onClose();
        },
      },
    );
  };

  return (
    <>
    <Popup
      className="input-material-history-modal-popup"
      visible={open}
      onHiding={onClose}
      hideOnOutsideClick
      showTitle={false}
      showCloseButton={false}
      width={1040}
      height="auto"
      wrapperAttr={{ class: "input-material-history-modal-wrapper" }}
    >
      <div className="input-material-history-modal">
        <div className="input-material-history-modal__title-bar">
          <span className="input-material-history-modal__title">
            투입자재이력
          </span>
          <button
            type="button"
            className="input-material-history-modal__close"
            aria-label="닫기"
            onClick={onClose}
          >
            <X size={20} strokeWidth={1.75} />
          </button>
        </div>

        <div className="input-material-history-modal__toolbar">
          <p className="input-material-history-modal__count">
            전체 {rows.length}건
          </p>
          <Button
            className="input-material-history-modal__delete-btn"
            variant="secondary"
            disabled={!effectiveSelectedRowKey}
            onClick={handleDelete}
          >
            삭제
          </Button>
        </div>

        <div className="input-material-history-modal__grid-wrap">
          <DataGrid
            ref={gridRef}
            className="input-material-history-modal__datagrid"
            keyExpr="rowKey"
            dataSource={rows}
            showBorders
            showColumnHeaders
            showColumnLines
            showRowLines
            columnAutoWidth={false}
            height="100%"
            width="100%"
            noDataText={isGridLoading || !hasOrdNo ? "" : "데이터가 없습니다."}
            selectedRowKeys={selectedRowKeys}
            onContentReady={handleContentReady}
            onSelectionChanged={handleSelectionChanged}
            onRowUpdating={handleRowUpdating}
          >
            <LoadPanel enabled={isGridLoading} showIndicator showPane />
            <Selection mode="single" />
            <Editing
              mode="batch"
              allowUpdating
              allowAdding={false}
              allowDeleting={false}
              startEditAction="dblClick"
            />
            <Scrolling
              mode="standard"
              useNative={true}
              showScrollbar="always"
            />
            <Column
              caption="작업지시번호"
              dataField="ordNo"
              alignment="left"
              width={130}
              allowEditing={false}
              cellRender={renderStringCell}
            />
            <Column
              caption="수불번호/순번"
              dataField="transactionDisplay"
              alignment="left"
              width={140}
              allowEditing={false}
              cellRender={renderStringCell}
            />
            <Column
              caption="품번"
              dataField="itmCd"
              alignment="left"
              width={110}
              allowEditing={false}
              cellRender={renderStringCell}
            />
            <Column
              caption="품명"
              dataField="itmNm"
              alignment="left"
              width="14%"
              allowEditing={false}
              cellRender={renderStringCell}
            />
            <Column
              caption="규격"
              dataField="itmSzNm"
              alignment="left"
              width="12%"
              allowEditing={false}
              cellRender={renderStringCell}
            />
            <Column
              caption="투입수량"
              dataField="inaudQty"
              dataType="number"
              alignment="right"
              width={100}
              cellRender={renderNumberCell}
              headerCellRender={renderInputQtyHeader}
            />
            <Column
              caption="투입일자"
              dataField="creDt"
              alignment="center"
              width={130}
              allowEditing={false}
              cellRender={renderCreatedDateCell}
              headerCellRender={renderInputDateHeader}
            />
            <Column
              caption="비고"
              dataField="inaudRmk"
              alignment="left"
              minWidth={120}
              cellRender={renderStringCell}
              headerCellRender={renderNoteHeader}
            />
          </DataGrid>
        </div>

        <div className="input-material-history-modal__footer">
          <Button
            variant="primary"
            className="input-material-history-modal__footer-confirm"
            onClick={() => setShowSaveConfirm(true)}
          >
            확인
          </Button>
          <Button variant="secondary" onClick={onClose}>
            취소
          </Button>
        </div>
      </div>
    </Popup>

    {showSaveConfirm && (
      <ConfirmPopup
        isOpen
        text="저장하시겠습니까?"
        btnCount="double"
        cancelText="취소"
        okText="확인"
        onCancel={() => setShowSaveConfirm(false)}
        onConfirm={handleConfirmSave}
      />
    )}
  </>
  );
};
