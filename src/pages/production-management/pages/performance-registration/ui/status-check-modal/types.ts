export type StatusCheckTabId = "defect" | "downtime" | "mold";

export type StatusCheckRow = {
  /** Stable DataGrid identity. Server rows key off their 코드 (unique per lot); local-only rows get a synthetic "pending-N" key. */
  rowKey: string;
  /** True for rows added locally that haven't been POSTed yet (no server record exists). */
  isPending: boolean;
  code: string;
  inspectionItem: string;
  minutesMm: string;
  remarks: string;
};

export type StatusCheckModalProps = {
  open: boolean;
  onClose: () => void;
  procLotNo: string;
  onConfirm?: () => void;
};
