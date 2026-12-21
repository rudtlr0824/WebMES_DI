import type { Product } from "@/features/product-master/update/model";

function getTodayForField(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** 상세 정보 — 25 fields (3 columns + 비고) */
export type ProductDetailFormValues = {
  classification: string;
  majorGroup: string;
  qualityInspectionTarget: string;
  usageStatus: string;
  goodsCode: string;
  goodsName: string;
  specification: string;
  auxiliaryItemName: string;
  unit: string;
  safetyStock: string;
  standardWorkTime: string;
  registrationDate: string;
  inventoryCycleCode: string;
  itemGroupSelect: string;
  goodsLargeGroup: string;
  classificationSelect: string;
  materialOrderMethod: string;
  leadTime: string;
  taktTime: string;
  minOrderQty: string;
  qualityInspectionType: string;
  storageNo: string;
  goodsMediumGroup: string;
  procurementCategory: string;
  unitWeight: string;
  lotSize: string;
  cycleTime: string;
  abcGrade: string;
  importInspectionTarget: string;
  remarks: string;
};

export const createEmptyProductDetailValues = (): ProductDetailFormValues => ({
  classification: "",
  majorGroup: "",
  qualityInspectionTarget: "Y",
  usageStatus: "사용",
  goodsCode: "",
  goodsName: "",
  specification: "",
  auxiliaryItemName: "",
  unit: "",
  safetyStock: "",
  standardWorkTime: "",
  registrationDate: getTodayForField(),
  inventoryCycleCode: "",
  itemGroupSelect: "",
  goodsLargeGroup: "",
  classificationSelect: "",
  materialOrderMethod: "",
  leadTime: "",
  taktTime: "",
  minOrderQty: "",
  qualityInspectionType: "",
  storageNo: "",
  goodsMediumGroup: "",
  procurementCategory: "",
  unitWeight: "",
  lotSize: "",
  cycleTime: "",
  abcGrade: "",
  importInspectionTarget: "",
  remarks: "",
});

export function productToDetailValues(p: Product): ProductDetailFormValues {
  const base = createEmptyProductDetailValues();
  return {
    ...base,
    classification: p.classification ?? "",
    majorGroup: p.majorGroup ?? "",
    qualityInspectionTarget: p.qualityInspectionTarget || "Y",
    usageStatus: p.usageStatus || "미사용",
    goodsCode: p.itemNumber ?? "",
    goodsName: p.itemName ?? "",
    specification: p.specification ?? "",
    auxiliaryItemName: "",
    unit: p.unit ?? "",
    itemGroupSelect: p.itemGroup ?? "",
    goodsLargeGroup: p.majorGroup2 ?? "",
    classificationSelect: p.classification2 ?? "",
    goodsMediumGroup: p.middleGroup ?? "",
    procurementCategory: p.procurementClassification ?? "",
  };
}
