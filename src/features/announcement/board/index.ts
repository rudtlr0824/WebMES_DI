import { createContext, useContext } from "react";
import type { NoticeCode } from "@/entities/notice/model/types";
import {
  createNoticeCreateStore,
  useCreateNoticeStore,
} from "../create/model/store";
import {
  createNoticeUpdateStore,
  useUpdateNoticeStore,
} from "../update/model/useUpdateNoticeStore";

/**
 * [1000] 공지사항과 [1800] 게시판은 같은 화면 · 같은 API(`/sys/notice`)다 — 게시글 구분
 * (`ntcCd`)과 이름만 다르다 (경식님 2026-10-23 노션 #8, 시안 4790:39848 이 같은 그림).
 * 화면 상태(고른 글 · 작성 중)는 구분마다 따로 둔다.
 */
export type NoticeBoard = {
  ntcCd: NoticeCode;
  /** 목록 헤더 이름 */
  title: string;
  useCreateStore: typeof useCreateNoticeStore;
  useUpdateStore: typeof useUpdateNoticeStore;
};

export const NOTICE_BOARDS: Record<NoticeCode, NoticeBoard> = {
  A: {
    ntcCd: "A",
    title: "공지사항",
    useCreateStore: useCreateNoticeStore,
    useUpdateStore: useUpdateNoticeStore,
  },
  C: {
    ntcCd: "C",
    title: "게시판",
    useCreateStore: createNoticeCreateStore(),
    useUpdateStore: createNoticeUpdateStore(),
  },
};

export const NoticeBoardContext = createContext<NoticeBoard>(NOTICE_BOARDS.A);

export const useNoticeBoard = () => useContext(NoticeBoardContext);
