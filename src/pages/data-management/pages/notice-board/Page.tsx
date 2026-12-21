import { Announcement } from "@/pages/system-management/pages/announcement/Page";

/**
 * [1800] 게시판 — [1000] 공지사항과 같은 화면 · 같은 API(`/sys/notice`)에 게시글 구분 C
 * (경식님 2026-10-23 노션 #8). 예전에는 예시 목록(mock)만 보였고 저장 · 수정 · 삭제가 꺼져 있었다.
 */
export const NoticeBoard = () => <Announcement ntcCd="C" />;
