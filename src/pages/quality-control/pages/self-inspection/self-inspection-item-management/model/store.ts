import { create } from "zustand";

type InspectionRibbonActions = {
  addRow: () => void;
  deleteRow: () => void;
  save: () => void | Promise<void>;
  canAdd: boolean;
  canDelete: boolean;
  canSave: boolean;
};

type PdfRibbonActions = {
  print: () => void;
  canPrint: boolean;
};

type SelfInspectionRibbonStore = {
  inspection: InspectionRibbonActions | null;
  setInspection: (inspection: InspectionRibbonActions | null) => void;
  pdf: PdfRibbonActions | null;
  setPdf: (pdf: PdfRibbonActions | null) => void;
};

export const useSelfInspectionRibbon = create<SelfInspectionRibbonStore>(
  (set) => ({
    inspection: null,
    setInspection: (inspection) => set({ inspection }),
    pdf: null,
    setPdf: (pdf) => set({ pdf }),
  }),
);
