export type BusinessPartnerCreateStore = {
  isCreateBusinessPartnerOpen: boolean;
  setIsCreateBusinessPartnerOpen: (payload: boolean) => void;
  businessPartnerEntries: null;
  getBusinessPartnerEntries: (payload: null) => void;
};

