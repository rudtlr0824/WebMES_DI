import { create } from "zustand";
import type { Notice, UpdateNoticeStore } from "./types";

/** 게시글 구분(공지사항 · 게시판)마다 따로 만든다 — 한쪽에서 고른 글이 다른 화면에 열리지 않게 */
export const createNoticeUpdateStore = () =>
  create<UpdateNoticeStore<Notice>>((set) => ({
    selectedNotice: null,
    setSelectedNotice: (payload) => set({ selectedNotice: payload }),
  }));

/** 공지사항(A) */
export const useUpdateNoticeStore = createNoticeUpdateStore();
