import { useRef } from "react";
import { RichTextEditor } from "../rich-text-editor";
import "./styles.scss";

/**
 * 수정 중 첨부파일을 어떻게 바꿀지 — 저장할 때 한 번에 서버로 보낸다
 * (`취소` 하면 아무것도 보내지 않는다). 바꾸지 않았으면 `null`.
 */
export type BoardFileChange = { kind: "replace"; file: File } | { kind: "remove" };

type BoardFormProps = {
  title: string;
  content: string;
  onTitleChange: (value: string) => void;
  onContentChange: (value: string) => void;
  /** 첨부파일 칸에 보일 파일명 — 새로 고른 파일 또는 등록돼 있던 파일 */
  fileName?: string | null;
  /** 파일을 고르면 부른다 — 없으면 `업로드` 를 누를 수 없다 */
  onFilePick?: (file: File) => void;
  /** 파일을 뺀다 — 없으면 `삭제` 를 누를 수 없다 */
  onFileRemove?: () => void;
  /**
   * 첨부파일 줄을 그린다 (기본 true). [1800] 게시판은 시안(4790:39848)에
   * 첨부파일 줄이 없고 파일 API 도 없어 끈다
   */
  showFile?: boolean;
};

/** 첨부파일을 base64 문자열(data URL)로 읽는다 — 공지·개발요청 API 가 파일을 문자열로 받는다 */
export const readFileAsBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

/**
 * 게시판 작성·수정 폼 — 시안 [1000] 공지사항 수정 (7095:73109).
 * `상세정보` 표 모양 그대로 [제목] / [첨부파일] / [내용] 세 줄이고, 수정 중에는
 * 작성자 · 등록일 · 수정일 줄이 빠진다. 추가와 수정이 같은 폼을 쓴다.
 * [1001] 개발요청등록은 따로 그린 수정 시안이 없어 같은 게시판 폼을 쓴다.
 */
export const BoardForm = ({
  title,
  content,
  onTitleChange,
  onContentChange,
  fileName,
  onFilePick,
  onFileRemove,
  showFile = true,
}: BoardFormProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="board-detail board-form">
      <div className="board-detail__row">
        <div className="board-detail__label">제목</div>
        <div className="board-detail__value">
          <input
            className="board-detail__input board-form__input"
            aria-label="제목"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
          />
        </div>
      </div>
      {showFile && (
        <div className="board-detail__row">
          <div className="board-detail__label">첨부파일</div>
          <div className="board-detail__value board-form__file">
            <input
              className="board-detail__input board-form__input"
              aria-label="첨부파일"
              value={fileName ?? ""}
              readOnly
              tabIndex={-1}
            />
            <div className="board-form__file-actions">
              <button
                type="button"
                className="board-form__file-btn"
                disabled={!onFilePick}
                onClick={() => fileInputRef.current?.click()}
              >
                업로드
              </button>
              <button
                type="button"
                className="board-form__file-btn"
                disabled={!onFileRemove || !fileName}
                onClick={() => {
                  onFileRemove?.();
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
              >
                삭제
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onFilePick?.(file);
              }}
            />
          </div>
        </div>
      )}
      <div className="board-detail__row board-detail__row--content">
        <div className="board-detail__label">내용</div>
        <div className="board-detail__value board-detail__value--content board-form__content">
          <RichTextEditor value={content} onValueChange={onContentChange} />
        </div>
      </div>
    </div>
  );
};
