import type { BusinessPartner } from "@/features/business-partner/update/model";

export type BusinessPartnerListProps = {
  companies: BusinessPartner[];
  isLoading?: boolean;
};

export type BusinessPartnerFormValues = {
  usageStatus: "사용" | "미사용";
  businessPartnerCode: string;
  businessPartnerName: string;
  businessRegistrationNumber: string;
  corporateRegistrationNumber: string;
  representativeName: string;
  representativePhone: string;
  businessType: string;
  industryType: string;
  transactionClassification: string;
  homepage: string;
  remarks: string;
};
