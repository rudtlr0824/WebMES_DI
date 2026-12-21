import { create } from "zustand";
import type { NoticeCreateStore } from "./types";

/** 게시글 구분(공지사항 · 게시판)마다 따로 만든다 — 한쪽 작성 상태가 다른 화면에 남지 않게 */
export const createNoticeCreateStore = () =>
  create<NoticeCreateStore>((set) => ({
    isCreateNoticeOpen: false,
    setIsCreateNoticeOpen: (payload) => set({ isCreateNoticeOpen: payload }),
    noticeEntries: null,
    getNoticeEntries: (payload) => set({ noticeEntries: payload }),
  }));

/** 공지사항(A) */
export const useCreateNoticeStore = createNoticeCreateStore();
