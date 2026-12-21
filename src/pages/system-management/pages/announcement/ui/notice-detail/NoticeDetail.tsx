import "./notice-detail.scss";
import { useNoticeBoard } from "@/features/announcement/board";
import { useRegisterRibbon } from "@/features/ribbon";
import {
  useNoticeDetail,
  useUpdateNotice,
  useDeleteNotice,
} from "@/entities/notice/api/queries";
import { downloadNoticeFile } from "@/entities/notice/api/api.service";
import {
  BoardDetailView,
  BoardForm,
  Button,
  PanelHeader,
  type BoardFileChange,
} from "@/shared";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import type { PopupType } from "../notice-editor/types";
import { PopupInitializer } from "../notice-editor/PopupInitializer";
import { extractApiErrorMessage, focusFormField } from "@/shared/lib";
import { focusNoticeEditor } from "../notice-editor/focus";

export const NoticeDetail = () => {
  const { ntcCd, useCreateStore, useUpdateStore } = useNoticeBoard();
  const { setIsCreateNoticeOpen } = useCreateStore();
  const { selectedNotice, setSelectedNotice } = useUpdateStore();
  const { data: detail, isLoading } = useNoticeDetail(selectedNotice?.ntcNo, ntcCd);

  /**
   * 수정·삭제 — 리본의 두 버튼은 빈 함수였다 (`onClick: () => {}`), 그래서
   * 눌러도 아무 일도 일어나지 않았다 (2026-09-28 지적). API 는 처음부터 있었다:
   * `PUT /sys/notice/{ntc_no}` 와 `DELETE /sys/notice/{ntc_no}`.
   *
   * 첨부파일 — 수정 중에 고르거나 뺀 것을 저장할 때 `POST`·`DELETE …/file` 로
   * 보낸다 (백엔드 안내 2026-10-15: PUT 은 제목·내용만, 파일은 따로).
   */
  const [isEditing, setIsEditing] = useState(false);
  const [values, setValues] = useState({ title: "", content: "" });
  const [fileChange, setFileChange] = useState<BoardFileChange | null>(null);
  const [popupType, setPopupType] = useState<PopupType>("initial");
  const updateNotice = useUpdateNotice();
  const deleteNotice = useDeleteNotice();

  const originalTitle = selectedNotice?.titDesc ?? "";
  const originalContent = detail?.subjDesc ?? "";

  // 다른 글을 고르면 수정 중이던 상태는 끝난다
  useEffect(() => {
    setIsEditing(false);
  }, [selectedNotice?.ntcNo]);

  const isDirty =
    isEditing &&
    (values.title !== originalTitle ||
      values.content !== originalContent ||
      fileChange !== null);

  // 수정 폼에 보일 파일명 — 새로 고른 파일, 뺐으면 빈 칸, 아니면 등록돼 있던 파일
  const originalFileName = detail?.fileNm ?? null;
  const editFileName =
    fileChange?.kind === "replace"
      ? fileChange.file.name
      : fileChange?.kind === "remove"
        ? null
        : originalFileName;
  useUnsavedChangesRegistration(isDirty);

  const startEdit = () => {
    setValues({ title: originalTitle, content: originalContent });
    setFileChange(null);
    setIsEditing(true);
  };

  const cancelEdit = () => {
    if (isDirty) return setPopupType("cancel-warn");
    setIsEditing(false);
  };

  const handleSave = async () => {
    const ntcNo = selectedNotice?.ntcNo;
    if (!ntcNo || updateNotice.isPending) return;
    // 팝업을 닫으면 비어 있던 칸에 커서가 간다 (10-07 Q4)
    const details = () =>
      document.querySelector<HTMLElement>(".notice-details");
    if (!values.title.trim()) {
      focusFormField(details);
      return setPopupType("no-title");
    }
    if (!values.content.trim()) {
      focusFormField(details, { selector: ".rich-text-editor" });
      return setPopupType("no-content");
    }

    try {
      await updateNotice.mutateAsync({
        ntcNo,
        ntcCd,
        titDesc: values.title,
        subjDesc: values.content,
        file: fileChange,
      });
      // 목록의 제목도 방금 고친 값으로 맞춘다 — 재조회 전까지 예전 제목이 남는다
      setSelectedNotice({ ...selectedNotice, titDesc: values.title });
      setIsEditing(false);
      setPopupType("edit-confirm");
    } catch (error) {
      toast.error(extractApiErrorMessage(error, "저장에 실패했습니다."));
    }
  };

  const handleDelete = async () => {
    const ntcNo = selectedNotice?.ntcNo;
    if (!ntcNo || deleteNotice.isPending) return;
    try {
      await deleteNotice.mutateAsync({ ntcNo, ntcCd });
      // 지워진 글은 더 이상 고를 수 없다 — 선택을 비워 목록 안내로 돌아간다
      setSelectedNotice(null);
      setIsEditing(false);
      setPopupType("delete-confirm");
    } catch (error) {
      toast.error(extractApiErrorMessage(error, "삭제에 실패했습니다."));
    }
  };

  // VER.3 리본 — 보기 모드: 추가/수정/삭제/인쇄, 수정 모드: 저장만
  useRegisterRibbon([
    {
      key: "add",
      onClick: () => {
        setIsCreateNoticeOpen(true);
        setSelectedNotice(null);
        focusNoticeEditor();
      },
      disabled: isEditing,
    },
    {
      key: "delete",
      onClick: () => setPopupType("delete-warn"),
      disabled: isEditing || !selectedNotice || deleteNotice.isPending,
    },
    {
      key: "edit",
      onClick: startEdit,
      disabled: isEditing || isLoading || !selectedNotice,
    },
    { key: "print", onClick: () => window.print(), disabled: isEditing },
    {
      key: "save",
      onClick: () => void handleSave(),
      disabled: !isEditing || updateNotice.isPending,
    },
  ]);

  const meta = (value?: string | null) => (isLoading ? "—" : (value ?? "—"));

  // VER.3 게시판 상세 — 시안 [1000] 공지사항 보기 (7095:73465):
  // [제목] / [작성자 · 등록일 · 수정일] / [첨부파일] / [내용] 을 표 모양으로 그린다.
  // 수정 모드는 시안 7095:73109 — 작성·수정 공통 폼(BoardForm)으로 바뀐다.
  return (
    <div className="notice-details panel">
      <PanelHeader title="상세정보">
        {isEditing && (
          <Button className="notice-details__cancel-btn" onClick={cancelEdit}>
            취소
          </Button>
        )}
      </PanelHeader>
      {isEditing ? (
        /* 첨부파일 업로드·삭제 — 수정 API(NoticeUpdateRequest)가 파일을 받지 않고
           파일만 지우는 API 도 없어 누를 수 없었다 — 2026-10-15 `…/file` API 로 연결.
           고르거나 빼면 여기서는 표시만 바꾸고, 서버에는 저장할 때 보낸다 */
        <BoardForm
          title={values.title}
          content={values.content}
          onTitleChange={(title) => setValues({ ...values, title })}
          onContentChange={(content) => setValues({ ...values, content })}
          fileName={editFileName}
          onFilePick={(file) => setFileChange({ kind: "replace", file })}
          // 등록돼 있던 파일이 없으면 지울 것도 없다 — 방금 고른 파일만 취소한다
          onFileRemove={() =>
            setFileChange(originalFileName ? { kind: "remove" } : null)
          }
        />
      ) : (
        <BoardDetailView
          title={originalTitle}
          author={meta(detail?.creUsrNm)}
          createdAt={meta(detail?.creDt)}
          updatedAt={meta(detail?.updDt)}
          fileName={detail?.fileNm}
          onDownload={
            selectedNotice
              ? (fileName) => downloadNoticeFile(selectedNotice.ntcNo, ntcCd, fileName)
              : undefined
          }
          contentHtml={isLoading ? "" : originalContent}
        />
      )}
      <PopupInitializer
        type={popupType}
        changeType={setPopupType}
        resetFields={() => setIsEditing(false)}
        onDeleteConfirm={() => void handleDelete()}
      />
    </div>
  );
};
