import type { Notice as ApiNotice } from "@/entities/notice/model/types";

export type UpdateNoticeStore<T> = {
  selectedNotice: T | null;
  setSelectedNotice: (payload: T | null) => void;
};

/** Same as API list item (GET /sys/notice); used for selected row and detail fetch by ntcNo */
export type Notice = ApiNotice;
