import type { ManJbMaterialHistory } from "@/entities/man-jb";

/** Grid row: API record + stable key (GET /man/jb/mtrl-his has no row id). */
export type InputMaterialHistoryRow = ManJbMaterialHistory & {
  rowKey: string;
  /** 수불번호 / 순번 display */
  transactionDisplay: string;
};

export type InputMaterialHistoryModalProps = {
  open: boolean;
  onClose: () => void;
  /** Query param `ordNo` (작업지시번호 / prodOrdNo from 1st grid). */
  ordNo: string;
  /** makeUsrId from the selected 실적이력 row — maps to rqstEmpeId in POST /man/inaud/save. */
  rqstEmpeId: string;
  onConfirm?: () => void;
};
