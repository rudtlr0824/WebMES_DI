export type WorkProcessType = {
  id: number;
  sequence: number;
  processNumber: string;
  processName: string;
  productionType: string;
  completionFlag: "Y" | "N";
};

export type PerformanceHistoryType = {
  id: number;
  sequence: number;
  manager: string;
  performanceQuantity: string;
  startAt: string;
  endAt: string;
};

export type InputMaterialType = {
  id: number;
  partNumber: string;
  partName: string;
  spec: string;
  totalQuantity: string;
  previousInputQuantity: string;
  remainingQuantity: string;
  inputQuantity: string;
  inputDate: string;
  note: string;
};

;
