export type BusinessPartner = {
  code: string;
  codeName: string;
  usageStatus: "사용" | "미사용";
  businessPartnerCode?: string;
  businessPartnerName?: string;
  businessRegistrationNumber?: string;
  corporateRegistrationNumber?: string;
  representativeName?: string;
  representativePhone?: string;
  businessType?: string;
  industryType?: string;
  transactionClassification?: string;
  homepage?: string;
  remarks?: string;
};

export type UpdateBusinessPartnerStore<T> = {
  selectedBusinessPartner: T | null;
  setSelectedBusinessPartner: (payload: T | null) => void;
};

