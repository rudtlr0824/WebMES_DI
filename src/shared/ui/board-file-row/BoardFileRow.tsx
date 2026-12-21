import { useState } from "react";
import { toast } from "sonner";
import { extractApiErrorMessage } from "@/shared/lib/api-error-message";
import { Download16Icon } from "@/shared/assets/images/icons";

type BoardFileRowProps = {
  /** 상세조회의 `fileNm` — 없으면 값 칸을 비운 채 행은 그린다 */
  fileName?: string | null;
  /** 파일을 받아 저장한다 — 실패하면 던진다 */
  onDownload: (fileName: string) => Promise<void>;
};

/**
 * 게시판 상세(`.board-detail`)의 `첨부파일` 행 — 공지사항·개발요청 (B7).
 *
 * 시안 [1000] 공지사항 보기(7095:73465)처럼 제목 · 작성자/등록일/수정일 ·
 * 첨부파일 · 내용을 늘 같은 36 행으로 둔다. 예전에는 [1800] 상세정보
 * (6010:183195)에 첨부파일 행이 없어 파일이 있는 글에만 그렸는데, 그러면 파일
 * 없는 글에서는 행이 사라져 내용이 위로 붙었다 (하산 2026-10-17 PPT 8쪽:
 * "작성자, 등록일, 수정일, 첨부파일 - 36px"). 파일이 없으면 값 칸만 비운다.
 * 파일명 모양은 [1000]: Regular 14 #414956 + 8 띄운 내려받기 아이콘 16
 * (`octicon:download-16`). 이름이나 아이콘을 누르면 내려받는다.
 */
export const BoardFileRow = ({ fileName, onDownload }: BoardFileRowProps) => {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleClick = async () => {
    if (!fileName || isDownloading) return;
    setIsDownloading(true);
    try {
      await onDownload(fileName);
    } catch (error) {
      toast.error(
        extractApiErrorMessage(error, "첨부파일을 내려받지 못했습니다."),
      );
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="board-detail__row">
      <div className="board-detail__label">첨부파일</div>
      <div className="board-detail__value">
        {fileName && (
          <button
            type="button"
            className="board-detail__file"
            title={`${fileName} 내려받기`}
            disabled={isDownloading}
            onClick={() => void handleClick()}
          >
            <span className="board-detail__file-name">{fileName}</span>
            <Download16Icon className="board-detail__file-icon" aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
};
