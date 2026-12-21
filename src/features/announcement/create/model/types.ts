type NoticeEntries = {
  title: string;
  content: string;
};

export type NoticeCreateStore = {
  isCreateNoticeOpen: boolean;
  setIsCreateNoticeOpen: (payload: boolean) => void;
  noticeEntries: NoticeEntries | null;
  getNoticeEntries: (payload: NoticeEntries | null) => void;
};
