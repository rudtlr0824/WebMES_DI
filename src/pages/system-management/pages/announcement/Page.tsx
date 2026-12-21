import { useState } from "react";
import { FilterGroup } from "@/features/filter";
import {
  NOTICE_BOARDS,
  NoticeBoardContext,
  useNoticeBoard,
} from "@/features/announcement/board";
import type { NoticeCode } from "@/entities/notice/model/types";
import { ResizableLayout } from "@/shared";
import { NoticeBoard, NoticeDetail, NoticeEditor } from "./ui";

/**
 * 공지사항 — 시안 [1800] 게시판 (4790:39848): 왼쪽 목록 646 · 스플리터 8 ·
 * 오른쪽 상세. 다른 화면과 같은 ResizableLayout 을 써서 스플리터 쪽 이중선과
 * 8px 간격이 같게 나온다 (전에는 자체 스플리터 8 + 열 간격 15 = 23px).
 * 646 / (1704 - 8) = 0.3809
 */
const NoticeBoardScreen = () => {
  const { useUpdateStore } = useNoticeBoard();
  const { selectedNotice } = useUpdateStore();
  // 리본 `검색` 칸 — 입력하는 대로 목록을 거르고, 비우면 전체로 돌아온다
  const [searchText, setSearchText] = useState("");

  return (
    <div className="layout">
      {/* VER.3 [1800] 4790:40010 — 조회 항목명 `날짜` */}
      <FilterGroup mainLabel="날짜" onSearchChange={setSearchText} />
      <main className="page-wrapper container">
        <ResizableLayout
          first={<NoticeBoard searchText={searchText} />}
          second={!selectedNotice ? <NoticeEditor /> : <NoticeDetail />}
          initialRatio={0.3809}
        />
      </main>
    </div>
  );
};

/** 게시글 구분 — 기본은 공지사항(A), [1800] 게시판은 C 로 같은 화면을 쓴다 */
export const Announcement = ({ ntcCd = "A" }: { ntcCd?: NoticeCode }) => (
  <NoticeBoardContext.Provider value={NOTICE_BOARDS[ntcCd]}>
    <NoticeBoardScreen />
  </NoticeBoardContext.Provider>
);
