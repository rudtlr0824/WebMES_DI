import { isRowInUse } from "@/shared";

import type { CdItemDetailItem, CdItemWritePayload } from "../../../api/types";
import {
  createEmptyProductDetailValues,
  type ProductDetailFormValues,
} from "./form-values";

function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
}

function pickStr(r: Record<string, unknown>, key: string): string {
  const v = r[key];
  return v == null ? "" : String(v);
}

/** ISO datetime(`2026-04-02T17:01:59.477`) → `yyyy-MM-dd` */
function pickDate(r: Record<string, unknown>, key: string): string {
  const v = pickStr(r, key);
  return v ? v.slice(0, 10).replaceAll("/", "-") : "";
}

function pickNum(r: Record<string, unknown>, key: string): number | null {
  const v = r[key];
  if (typeof v === "number" && !Number.isNaN(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    if (!Number.isNaN(n)) return n;
  }
  return null;
}

/**
 * `deltFlg`: `Y` = 미사용(soft delete), `N` = 사용.
 * `toDeltFlg` va 프로젝트 전역 `isRowInUse` 와 같은 규칙을 쓴다.
 */
function toUsageStatus(deltFlg: string | undefined): "사용" | "미사용" {
  return isRowInUse(deltFlg) ? "사용" : "미사용";
}

/**
 * 품질검사대상 — 서버가 준 `actInspFlg` 를 그대로 반영한다.
 * 비어 있으면 `N`: 지금까지 이 값을 보낸 적이 없어 기존 품목은 대부분 비어 있고,
 * 화면이 `Y` 를 보여 주면 저장하지 않은 값을 저장된 것처럼 읽게 된다.
 */
function toInspectionTarget(actInspFlg: string): "Y" | "N" {
  return actInspFlg.trim().toUpperCase() === "Y" ? "Y" : "N";
}

function toDeltFlg(usageStatus: string): string {
  const v = String(usageStatus ?? "").trim();
  // Soft delete flag: Y=deleted, N=active
  return v === "미사용" ? "Y" : "N";
}

function normalizeAllToEmpty(value: string): string {
  const v = String(value ?? "").trim();
  const upper = v.toUpperCase();
  if (v === "전체" || upper === "ALL") return "";
  return v;
}

export type ItemDetailMeta = {
  deltFlg: string;
  mtrlNmCd: string;
  prodLocCd: string;
  n1stItmGrpCd: string;
  n2ndItmGrpCd: string;
  itmLocCd: string;
  actInspFlg: string;
  uomCd: string;
  abcCd: string;
  qltyInspCd: string;
  inspItmGrpCd: string;
};

export const emptyItemDetailMeta = (): ItemDetailMeta => ({
  deltFlg: "N",
  mtrlNmCd: "",
  prodLocCd: "",
  n1stItmGrpCd: "",
  n2ndItmGrpCd: "",
  itmLocCd: "",
  actInspFlg: "",
  uomCd: "",
  abcCd: "",
  qltyInspCd: "",
  inspItmGrpCd: "",
});

export function metaFromCdItemDetail(item: CdItemDetailItem): ItemDetailMeta {
  const r = asRecord(item);
  return {
    deltFlg: item.deltFlg ?? "N",
    mtrlNmCd: pickStr(r, "mtrlNmCd"),
    prodLocCd: item.prodLocCd ?? "",
    n1stItmGrpCd: pickStr(r, "n1stItmGrpCd"),
    n2ndItmGrpCd: pickStr(r, "n2ndItmGrpCd") || pickStr(r, "n2stItmGrpCd"),
    itmLocCd: pickStr(r, "itmLocCd"),
    actInspFlg: pickStr(r, "actInspFlg"),
    uomCd: item.uomCd ?? "",
    abcCd: item.abcCd ?? "",
    qltyInspCd: pickStr(r, "qltyInspCd"),
    inspItmGrpCd: pickStr(r, "inspItmGrpCd"),
  };
}

function parseNum(s: string, def = 0): number {
  const n = Number(String(s).replace(/,/g, ""));
  return Number.isFinite(n) ? n : def;
}

export function cdItemDetailToFormValues(
  item: CdItemDetailItem,
): ProductDetailFormValues {
  const r = asRecord(item);
  const base = createEmptyProductDetailValues();
  return {
    ...base,
    classification: item.itmGrpClssNm ?? item.itmGrpClssCd ?? "",
    majorGroup: item.itmGrpClssNm ?? item.itmGrpClssCd ?? "",
    goodsCode: item.itmCd ?? "",
    goodsName: item.itmNm ?? "",
    specification: item.itmSzNm ?? "",
    auxiliaryItemName: pickStr(r, "carItmNm"),
    // Select value keeps code; label is resolved from item-rep options.
    storageNo: item.prodLocCd ?? "",
    itemGroupSelect: pickStr(r, "mtrlNmNm") || pickStr(r, "mtrlNmCd"),
    goodsLargeGroup: pickStr(r, "n1stItmGrpCd") || pickStr(r, "n1stItmGrpNm"),
    goodsMediumGroup:
      pickStr(r, "n2ndItmGrpCd") ||
      pickStr(r, "n2stItmGrpCd") ||
      pickStr(r, "n2stItmGrpNm"),
    // Select value is code (`M`/`G`), not display name.
    classificationSelect: item.itmGrpClssCd ?? item.itmGrpClssNm ?? "",
    // 조달구분은 `itmLocCd`(코드)/`itmLocNm`(코드명) 이다 — `subItmCd` 가 아니다.
    procurementCategory: pickStr(r, "itmLocCd") || pickStr(r, "itmLocNm"),
    unit:
      pickStr(r, "uomCd") ||
      String(item.uomCd ?? "").trim() ||
      (item.uomNm ?? ""),
    unitWeight: item.uomWgt != null ? String(item.uomWgt) : "",
    leadTime: item.ldTmVal != null ? String(item.ldTmVal) : "",
    lotSize: item.lotVal != null ? String(item.lotVal) : "",
    abcGrade:
      pickStr(r, "abcCd") ||
      String(item.abcCd ?? "").trim() ||
      (item.abcNm ?? ""),
    safetyStock: item.sfstkQty != null ? String(item.sfstkQty) : "",
    standardWorkTime:
      pickNum(r, "stoTmVal") != null
        ? String(pickNum(r, "stoTmVal"))
        : item.uomRunWgt != null
          ? String(item.uomRunWgt)
          : "",
    taktTime: pickNum(r, "tactTmVal") != null ? String(pickNum(r, "tactTmVal")) : "",
    cycleTime: pickNum(r, "cycTmVal") != null ? String(pickNum(r, "cycTmVal")) : "",
    registrationDate: pickDate(r, "creDt"),
    minOrderQty: pickNum(r, "moqQty") != null ? String(pickNum(r, "moqQty")) : "",
    inventoryCycleCode: pickStr(r, "actInspCd"),
    qualityInspectionType:
      pickStr(r, "qltyInspCd") || pickStr(r, "qltyInspNm"),
    importInspectionTarget:
      pickStr(r, "inspItmGrpCd") || pickStr(r, "inspItmGrpNm"),
    materialOrderMethod: pickStr(r, "itmOrdCd"),
    remarks: pickStr(r, "itmDesc"),
    qualityInspectionTarget: toInspectionTarget(pickStr(r, "actInspFlg")),
    usageStatus: toUsageStatus(item.deltFlg),
  };
}

/**
 * 이미지는 여기서 다루지 않는다 — `ItmInsRequest`/`ItmUpdRequest` 에 이미지 필드가
 * 없고, `POST|PUT|DELETE /cd/item/image` 로 따로 보낸다 (김연식 2026-09-16 확답).
 */
export function formValuesToCdItemWritePayload(
  values: ProductDetailFormValues,
  meta: ItemDetailMeta,
  /** 불러온 직후의 폼 값 — 사용자가 바꾼 칸을 가려내는 기준 */
  initial?: ProductDetailFormValues,
): CdItemWritePayload {
  /**
   * 코드 칸의 보낼 값.
   * 폼 값에는 코드 대신 코드명이 들어 있을 때가 있어(상세 응답에 코드가 비면
   * 이름으로 채운다) 예전엔 불러온 코드(meta)를 늘 앞세웠다. 그래서 사용자가
   * 값을 바꿔도 옛 값이 나갔다 — 단위 M → g 저장 후 다시 열면 M (2026-09-29 확인).
   * 이제 사용자가 바꾼 칸은 새 값(콤보 option 의 value = 코드)을 보내고,
   * 그대로인 칸만 예전처럼 meta 를 앞세운다.
   */
  const codeOf = (field: keyof ProductDetailFormValues, metaCode: string) => {
    const current = String(values[field] ?? "").trim();
    const loaded = String(initial?.[field] ?? "").trim();
    if (initial && current !== loaded) return current;
    return metaCode || current;
  };

  // POST/PUTda juft field bo‘lsa `...CD` yuboriladi.
  const prodLocCd = values.storageNo.trim() || meta.prodLocCd;
  const uomCd = codeOf("unit", meta.uomCd);
  const mtrlNmCd = codeOf("itemGroupSelect", meta.mtrlNmCd);
  const n1stItmGrpCd = codeOf("goodsLargeGroup", meta.n1stItmGrpCd);
  const n2ndItmGrpCd = codeOf("goodsMediumGroup", meta.n2ndItmGrpCd);
  const itmLocCd = values.procurementCategory.trim() || meta.itmLocCd;
  const qltyInspCd = codeOf("qualityInspectionType", meta.qltyInspCd);
  const inspItmGrpCd = codeOf("importInspectionTarget", meta.inspItmGrpCd);
  const abcCd = codeOf("abcGrade", meta.abcCd);
  const itmGrpClssCd = normalizeAllToEmpty(values.classificationSelect);

  return {
    itmCd: values.goodsCode.trim(),
    prodLocCd,
    itmNm: values.goodsName.trim(),
    itmSzNm: values.specification,
    itmGrpClssCd,
    uomCd,
    uomWgt: parseNum(values.unitWeight),
    ldTmVal: parseNum(values.leadTime),
    lotVal: parseNum(values.lotSize),
    abcCd,
    actInspCd: values.inventoryCycleCode.trim(),
    qltyInspCd,
    n1stItmGrpCd,
    n2ndItmGrpCd,
    itmOrdCd: values.materialOrderMethod.trim(),
    sfstkQty: parseNum(values.safetyStock),
    deltFlg: toDeltFlg(values.usageStatus) || meta.deltFlg || "N",
    carItmNm: values.auxiliaryItemName.trim(),
    inspItmGrpCd,
    stoTmVal: parseNum(values.standardWorkTime),
    cycTmVal: parseNum(values.cycleTime),
    tactTmVal: parseNum(values.taktTime),
    moqQty: parseNum(values.minOrderQty),
    mtrlNmCd,
    itmLocCd,
    actInspFlg: values.qualityInspectionTarget === "Y" ? "Y" : "N",
    itmDesc: values.remarks.trim(),
  };
}
