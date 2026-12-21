import type { BusinessPartner } from "@/features/business-partner/update/model";
import type { BusinessPartnerFormValues } from "../model/types";
import type { CoListItem, CoWritePayload } from "./types";

/** deltFlg("Y"/"N"/"사용"/"미사용") → 사용여부 */
export function toUsageStatus(deltFlg?: string): "사용" | "미사용" {
  const v = String(deltFlg ?? "").trim().toUpperCase();
  if (v === "Y" || v === "미사용") return "미사용";
  return "사용";
}

/** GET `/cd/co` 아이템 → 화면 거래처 (목록 + 상세 폼 값 포함) */
export function coItemToBusinessPartner(item: CoListItem): BusinessPartner {
  const coNo = item.coNo ?? "";
  return {
    code: coNo,
    codeName: item.coNm ?? "",
    usageStatus: toUsageStatus(item.deltFlg),
    businessPartnerCode: coNo,
    businessPartnerName: item.coNm ?? "",
    businessRegistrationNumber: item.coRgstNo ?? "",
    corporateRegistrationNumber: item.corpCd ?? "",
    representativeName: item.prsdNm ?? "",
    representativePhone: item.hdqtrPhnNo ?? "",
    businessType: item.n1stBizCondCd ?? "",
    industryType: item.n1stBztpCd ?? "",
    transactionClassification: item.trdCateCd ?? "",
    homepage: item.hmpgAddr ?? "",
    remarks: item.coRmk ?? "",
  };
}

/** 상세 폼 값 → POST/PUT `/cd/co` body */
export function formToCoPayload(
  values: BusinessPartnerFormValues,
): CoWritePayload {
  return {
    coNo: values.businessPartnerCode.trim(),
    coNm: values.businessPartnerName.trim(),
    coRgstNo: values.businessRegistrationNumber.trim() || undefined,
    corpCd: values.corporateRegistrationNumber.trim() || undefined,
    prsdNm: values.representativeName.trim() || undefined,
    hdqtrPhnNo: values.representativePhone.trim() || undefined,
    n1stBizCondCd: values.businessType || undefined,
    n1stBztpCd: values.industryType || undefined,
    trdCateCd: values.transactionClassification || undefined,
    hmpgAddr: values.homepage.trim() || undefined,
    coRmk: values.remarks.trim() || undefined,
    deltFlg: values.usageStatus === "미사용" ? "Y" : "N",
  };
}
