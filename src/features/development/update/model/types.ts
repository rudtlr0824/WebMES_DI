import type { Request as ApiRequest } from "@/entities/request/model/types";

export type UpdateDevelopmentStore<T> = {
  selectedDevelopment: T | null;
  setSelectedDevelopment: (payload: T | null) => void;
};

/** Same as API list item (GET /sys/request); used for selected row and detail fetch by ntcNo */
export type Development = ApiRequest;
