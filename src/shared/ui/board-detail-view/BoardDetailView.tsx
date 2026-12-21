import { BoardFileRow } from "../board-file-row";

type BoardDetailViewProps = {
  title?: string;
  author?: string;
  createdAt?: string;
  updatedAt?: string;
  /** 첨부파일 — 없으면 값 칸을 비운 채 행은 그린다 */
  fileName?: string | null;
  onDownload?: (fileName: string) => Promise<void>;
  /** 내용 HTML */
  contentHtml?: string;
};

const noDownload = async () => {};

/**
 * 게시판 상세(`.board-detail`) 보기 표 — 공지사항 · 개발요청 공통.
 * [제목] / [작성자 · 등록일 · 수정일] / [첨부파일] / [내용] (시안 [1000] 7095:73465).
 * 아무것도 고르지 않았을 때도 이 표를 값 없이 그린다 (유진선 2026-10-27
 * "항목을 선택하지 않아도 상세정보 폼을 표시하고, 값만 비워 주세요") — 예전에는
 * "목록에서 항목을 선택해 주세요." 안내만 있었다.
 */
export const BoardDetailView = ({
  title = "",
  author = "",
  createdAt = "",
  updatedAt = "",
  fileName,
  onDownload = noDownload,
  contentHtml = "",
}: BoardDetailViewProps) => (
  <div className="board-detail">
    <div className="board-detail__row">
      <div className="board-detail__label">제목</div>
      <div className="board-detail__value">{title}</div>
    </div>
    <div className="board-detail__row">
      <div className="board-detail__label">작성자</div>
      <div className="board-detail__value">{author}</div>
      <div className="board-detail__label">등록일</div>
      <div className="board-detail__value">{createdAt}</div>
      <div className="board-detail__label">수정일</div>
      <div className="board-detail__value">{updatedAt}</div>
    </div>
    {/* 첨부파일 — 보기 모드는 내려받기만. 파일이 없어도, 불러오는 중에도 행은 남긴다 */}
    <BoardFileRow fileName={fileName} onDownload={onDownload} />
    <div className="board-detail__row board-detail__row--content">
      <div className="board-detail__label">내용</div>
      <div className="board-detail__value board-detail__value--content">
        <div
          className="board-detail__html"
          dangerouslySetInnerHTML={{ __html: contentHtml }}
        />
      </div>
    </div>
  </div>
);
