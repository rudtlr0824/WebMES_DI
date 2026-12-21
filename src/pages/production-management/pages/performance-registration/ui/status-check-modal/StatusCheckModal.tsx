import { useCallback, useMemo, useRef, useState } from "react";
import { Popup } from "devextreme-react/popup";
import { X } from "lucide-react";
import { Button, ConfirmPopup, CodeSelectBox, toCodeOptions } from "@/shared";
import {
  DataGrid,
  Column,
  Editing,
  LoadPanel,
  RequiredRule,
  Scrolling,
  Selection,
} from "devextreme-react/data-grid";
import type { DataGridTypes } from "devextreme-react/data-grid";
import {
  useManProdBadList,
  useManProdIdleList,
  useManProdMoldList,
  useCreateManProdBadMutation,
  useUpdateManProdBadMutation,
  useDeleteManProdBadMutation,
  useCreateManProdIdleMutation,
  useUpdateManProdIdleMutation,
  useDeleteManProdIdleMutation,
  useCreateManProdMoldMutation,
  useUpdateManProdMoldMutation,
  useDeleteManProdMoldMutation,
} from "@/entities/man-jb";
import { useSysCodeByClass } from "@/entities/sys-code";
import type { StatusCheckModalProps, StatusCheckRow, StatusCheckTabId } from "./types";
import "./styles.scss";

type StatusCheckTabConfig = {
  id: StatusCheckTabId;
  label: string;
  /** clss_tp_cd used to fetch the 코드 combo box options via GET /sys/code/{clss_tp_cd} */
  clssTpCd: string;
  /** Caption for the auto-filled name column (불량명/비가동요인/점검항목) */
  nameLabel: string;
  /** Caption for the quantity column (수량 vs 분(mm)) */
  qtyLabel: string;
  /** 분(mm) columns are 3-digit numbers; 수량 has no such constraint */
  qtyMaxLength?: number;
};

const TAB_CONFIG: StatusCheckTabConfig[] = [
  { id: "defect", label: "불량 현황", clssTpCd: "Q-002", nameLabel: "불량명", qtyLabel: "수량" },
  { id: "downtime", label: "비가동 현황", clssTpCd: "Q-007", nameLabel: "비가동요인", qtyLabel: "분(mm)", qtyMaxLength: 3 },
  { id: "mold", label: "금형점검 현황", clssTpCd: "Q-009", nameLabel: "점검항목", qtyLabel: "분(mm)", qtyMaxLength: 3 },
];

const EMPTY_PENDING: Record<StatusCheckTabId, StatusCheckRow[]> = {
  defect: [],
  downtime: [],
  mold: [],
};

export const StatusCheckModal = ({
  open,
  onClose,
  procLotNo,
  onConfirm,
}: StatusCheckModalProps) => {
  const [activeTab, setActiveTab] = useState<StatusCheckTabId>("defect");
  const [selectedRowKey, setSelectedRowKey] = useState<string | null>(null);
  const [pendingRows, setPendingRows] = useState<Record<StatusCheckTabId, StatusCheckRow[]>>(EMPTY_PENDING);
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);
  // The list endpoints don't return a row id (no `seq`), so 코드 — unique per lot —
  // is used as the DataGrid identity. Locally-added rows start with an empty 코드,
  // so they get a synthetic "pending-N" key until they're saved.
  const pendingSeqRef = useRef(0);

  const activeTabConfig = TAB_CONFIG.find((tab) => tab.id === activeTab) ?? TAB_CONFIG[0];
  const { data: codeOptions = [], isLoading: codeOptionsLoading } =
    useSysCodeByClass(open ? activeTabConfig.clssTpCd : null);

  // A안: 코드 콤보 — 코드+코드명 2컬럼 드롭다운 옵션 (셀은 코드 저장 valueExpr=clssCd)
  const codeSelectOptions = useMemo(
    () => toCodeOptions(codeOptions, { code: "clssCd", name: "clssDesc" }),
    [codeOptions],
  );
  // 조회 셀에서 코드 → 코드명(clssDesc) 표기용 (기존 Lookup displayExpr 동작 유지)
  const codeNameByCode = useMemo(
    () => new Map(codeSelectOptions.map((o) => [o.value, o.label])),
    [codeSelectOptions],
  );

  const listOpts = { enabled: open && Boolean(procLotNo) };

  const { data: badRows = [], isFetching: badFetching } = useManProdBadList(
    { procLotNo },
    { ...listOpts, enabled: listOpts.enabled && activeTab === "defect" },
  );
  const { data: idleRows = [], isFetching: idleFetching } = useManProdIdleList(
    { procLotNo },
    { ...listOpts, enabled: listOpts.enabled && activeTab === "downtime" },
  );
  const { data: moldRows = [], isFetching: moldFetching } = useManProdMoldList(
    { procLotNo },
    { ...listOpts, enabled: listOpts.enabled && activeTab === "mold" },
  );

  const createBad = useCreateManProdBadMutation();
  const updateBad = useUpdateManProdBadMutation();
  const deleteBad = useDeleteManProdBadMutation();
  const createIdle = useCreateManProdIdleMutation();
  const updateIdle = useUpdateManProdIdleMutation();
  const deleteIdle = useDeleteManProdIdleMutation();
  const createMold = useCreateManProdMoldMutation();
  const updateMold = useUpdateManProdMoldMutation();
  const deleteMold = useDeleteManProdMoldMutation();

  const activeRows =
    activeTab === "defect" ? badRows
    : activeTab === "downtime" ? idleRows
    : moldRows;

  const isFetching =
    activeTab === "defect" ? badFetching
    : activeTab === "downtime" ? idleFetching
    : moldFetching;

  const handleAdd = () => {
    const rowKey = `pending-${pendingSeqRef.current++}`;
    setPendingRows((prev) => ({
      ...prev,
      [activeTab]: [
        ...prev[activeTab],
        { rowKey, isPending: true, code: "", inspectionItem: "", minutesMm: "", remarks: "" },
      ],
    }));
  };

  const rows: StatusCheckRow[] = [
    ...activeRows.map((r): StatusCheckRow => {
      if (activeTab === "defect") {
        const bad = r as typeof badRows[number];
        return { rowKey: bad.proc_bad_cd, isPending: false, code: bad.proc_bad_cd, inspectionItem: bad.proc_bad_nm ?? "", minutesMm: String(bad.itm_qty), remarks: bad.itm_bad_rmk ?? "" };
      } else if (activeTab === "downtime") {
        const idle = r as typeof idleRows[number];
        return { rowKey: idle.idle_bad_cd, isPending: false, code: idle.idle_bad_cd, inspectionItem: idle.idle_bad_nm, minutesMm: String(idle.idle_mnts), remarks: idle.idle_rmk ?? "" };
      } else {
        const mold = r as typeof moldRows[number];
        return { rowKey: mold.mold_insp_cd, isPending: false, code: mold.mold_insp_cd, inspectionItem: mold.mold_insp_nm ?? "", minutesMm: String(mold.insp_qty), remarks: mold.mold_insp_rmk ?? "" };
      }
    }),
    ...pendingRows[activeTab],
  ];

  const handleDelete = () => {
    if (selectedRowKey == null) return;

    const selectedRow = rows.find((r) => r.rowKey === selectedRowKey);
    if (!selectedRow) return;

    if (selectedRow.isPending) {
      // local-only row — remove from pending state, no API call
      setPendingRows((prev) => ({
        ...prev,
        [activeTab]: prev[activeTab].filter((r) => r.rowKey !== selectedRowKey),
      }));
      setSelectedRowKey(null);
      return;
    }

    if (activeTab === "defect") {
      deleteBad.mutate({ proc_lot_no: procLotNo, proc_bad_cd: selectedRow.code });
    } else if (activeTab === "downtime") {
      deleteIdle.mutate({ proc_lot_no: procLotNo, proc_idle_cd: selectedRow.code });
    } else {
      deleteMold.mutate({ proc_lot_no: procLotNo, proc_mold_cd: selectedRow.code });
    }
    setSelectedRowKey(null);
  };

  const handleRowUpdating = useCallback(
    (e: DataGridTypes.RowUpdatingEvent<StatusCheckRow, string>) => {
      e.cancel = true;
      const merged: StatusCheckRow = { ...e.oldData, ...e.newData };
      const rowKey = e.key;

      if (merged.isPending) {
        // local-only row — update pending state, no API call yet
        setPendingRows((prev) => ({
          ...prev,
          [activeTab]: prev[activeTab].map((r) => (r.rowKey === rowKey ? merged : r)),
        }));
        return;
      }

      if (activeTab === "defect") {
        updateBad.mutate({
          proc_lot_no: procLotNo,
          proc_bad_cd: merged.code,
          itm_qty: Number(merged.minutesMm),
          itm_bad_rmk: merged.remarks,
        });
      } else if (activeTab === "downtime") {
        updateIdle.mutate({
          proc_lot_no: procLotNo,
          idle_bad_cd: merged.code,
          idle_mnts: Number(merged.minutesMm),
          idle_rmk: merged.remarks,
        });
      } else {
        updateMold.mutate({
          proc_lot_no: procLotNo,
          mold_insp_cd: merged.code,
          insp_qty: Number(merged.minutesMm),
          mold_insp_rmk: merged.remarks,
        });
      }
    },
    [activeTab, procLotNo, updateBad, updateIdle, updateMold, setPendingRows],
  );

  const handleConfirmSave = () => {
    setShowSaveConfirm(false);
    pendingRows.defect.forEach((row) =>
      createBad.mutate({
        proc_lot_no: procLotNo,
        proc_bad_cd: row.code,
        itm_qty: Number(row.minutesMm),
        itm_bad_rmk: row.remarks,
      }),
    );
    pendingRows.downtime.forEach((row) =>
      createIdle.mutate({
        proc_lot_no: procLotNo,
        idle_bad_cd: row.code,
        idle_mnts: Number(row.minutesMm),
        idle_rmk: row.remarks,
      }),
    );
    pendingRows.mold.forEach((row) =>
      createMold.mutate({
        proc_lot_no: procLotNo,
        mold_insp_cd: row.code,
        insp_qty: Number(row.minutesMm),
        mold_insp_rmk: row.remarks,
      }),
    );
    onConfirm?.();
    onClose();
  };

  return (
    <>
      <Popup
        className="status-check-modal-popup"
        visible={open}
        onHiding={onClose}
        hideOnOutsideClick
        showTitle={false}
        showCloseButton={false}
        width={900}
        height="auto"
        wrapperAttr={{ class: "status-check-modal-wrapper" }}
      >
        <div className="status-check-modal">
          <div className="status-check-modal__title-bar">
            <span className="status-check-modal__title">현황 확인</span>
            <button
              type="button"
              className="status-check-modal__close"
              aria-label="닫기"
              onClick={onClose}
            >
              <X size={20} strokeWidth={1.75} />
            </button>
          </div>

          <div className="status-check-modal__toolbar">
            <div className="status-check-modal__tabs" role="tablist">
              {TAB_CONFIG.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  className={`status-check-modal__tab ${
                    activeTab === tab.id ? "status-check-modal__tab--active" : ""
                  }`}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setSelectedRowKey(null);
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="status-check-modal__toolbar-actions">
              <Button
                className="status-check-modal__tab --add"
                variant="primary"
                onClick={handleAdd}
              >
                추가
              </Button>
              <Button
                className="status-check-modal__tab"
                variant="secondary"
                disabled={selectedRowKey == null}
                onClick={handleDelete}
              >
                삭제
              </Button>
            </div>
          </div>

          <div className="status-check-modal__table-head">
            <p className="status-check-modal__count">전체 {rows.length}건</p>
          </div>

          <div className="status-check-modal__grid-wrap">
            <DataGrid
              key={activeTab}
              className="status-check-modal__datagrid"
              keyExpr="rowKey"
              dataSource={rows}
              showBorders
              showColumnLines
              showRowLines
              columnAutoWidth={false}
              focusedRowEnabled
              repaintChangesOnly
              height="100%"
              width="100%"
              noDataText={isFetching ? "" : "데이터가 없습니다."}
              onRowUpdating={handleRowUpdating}
              onSelectionChanged={(e) => {
                const key = e.selectedRowKeys?.[0];
                setSelectedRowKey(typeof key === "string" ? key : null);
              }}
            >
              <LoadPanel enabled={isFetching} showIndicator showPane />
              <Scrolling
                mode="standard"
                useNative={true}
                showScrollbar="always"
              />
              <Selection mode="single" showCheckBoxesMode="none" />
              <Editing
                mode="cell"
                allowUpdating
                allowAdding={false}
                allowDeleting={false}
                startEditAction="click"
                selectTextOnEditStart
              />
              <Column
                caption="코드"
                dataField="code"
                width={120}
                alignment="left"
                setCellValue={(newData, value, currentRowData) => {
                  (newData as StatusCheckRow).code = value as string;
                  (newData as StatusCheckRow).inspectionItem =
                    codeOptions.find((option) => option.clssCd === value)?.clssDesc ??
                    (currentRowData as StatusCheckRow).inspectionItem;
                }}
                // 조회 셀: 코드명(clssDesc) 표기 — 기존 Lookup displayExpr 동작 유지
                cellRender={({ value }) => {
                  const code = String(value ?? "");
                  return <span>{codeNameByCode.get(code) ?? code}</span>;
                }}
                // A안 편집: 코드/코드명 헤더 드롭다운 (셀에는 코드 저장)
                editCellRender={(cell) => (
                  <CodeSelectBox
                    data={codeSelectOptions}
                    value={String(cell.value ?? "")}
                    onChange={(v) => {
                      cell.setValue(v);
                      // 값을 고르면 편집을 닫는다 — 닫지 않으면 셀 편집기가
                      // 다시 그려지면서 autoOpen 이 목록을 또 펼친다.
                      cell.component.closeEditCell();
                    }}
                    autoOpen
                    loading={codeOptionsLoading}
                  />
                )}
              >
                <RequiredRule message="[코드]을 입력해주세요." />
              </Column>
              <Column
                caption={activeTabConfig.nameLabel}
                dataField="inspectionItem"
                alignment="left"
                allowEditing={false}
              />
              <Column
                caption={activeTabConfig.qtyLabel}
                dataField="minutesMm"
                width={140}
                alignment="right"
                editorOptions={
                  activeTabConfig.qtyMaxLength
                    ? { maxLength: activeTabConfig.qtyMaxLength }
                    : undefined
                }
              >
                <RequiredRule message={`[${activeTabConfig.qtyLabel}]을 입력해주세요.`} />
              </Column>
              <Column
                caption="비고"
                dataField="remarks"
                alignment="left"
                cellRender={({ value }) => (
                  <div className="custom-table-cell left">{value}</div>
                )}
              />
            </DataGrid>
          </div>

          <div className="status-check-modal__footer">
            <Button
              variant="primary"
              className="status-check-modal__footer-confirm"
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
