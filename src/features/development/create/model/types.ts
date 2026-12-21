type DevelopmentEntries = {
  title: string;
  content: string;
};

export type DevelopmentCreateStore = {
  isCreateDevelopmentOpen: boolean;
  setIsCreateDevelopmentOpen: (payload: boolean) => void;
  developmentEntries: DevelopmentEntries | null;
  getDevelopmentEntries: (payload: DevelopmentEntries | null) => void;
};
