import { useNoticeBoard } from "@/features/announcement/board";
import type { Notice } from "@/features/announcement/update/model";
import "../notice-detail/notice-detail.scss";
import {
  BoardDetailView,
  BoardForm,
  Button,
  PanelHeader,
  readFileAsBase64,
} from "@/shared";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { useRegisterRibbon } from "@/features/ribbon";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import { useCreateNotice } from "@/entities/notice/api/queries";
import type { PopupType } from "./types";
import { PopupInitializer } from "./PopupInitializer";
import { extractApiErrorMessage } from "@/shared/lib";
import { focusNoticeEditor } from "./focus";

export const NoticeEditor = () => {
  const { ntcCd, useCreateStore, useUpdateStore } = useNoticeBoard();
  const { isCreateNoticeOpen, setIsCreateNoticeOpen } = useCreateStore();
  const { setSelectedNotice } = useUpdateStore();
  const [popupType, setPopupType] = useState<PopupType>("initial");
  /**
   * 방금 저장한 공지 — `저장되었습니다.` 팝업을 닫으면 목록에서 고르고 상세를
   * 연다 (B6). 예전에는 등록 API 가 새 번호를 주지 않아 저장 뒤 오른쪽에
   * "목록에서 항목을 선택해 주세요." 만 남았다. 팝업이 이 편집기 안에 있어
   * 바로 상세로 바꾸면 팝업이 함께 사라지므로 닫힌 뒤에 연다.
   */
  const savedNoticeRef = useRef<Notice | null>(null);
  const [values, setValues] = useState({ title: "", content: "" });
  const [file, setFile] = useState<File | null>(null);

  const createNotice = useCreateNotice();

  const isDirty = Boolean(values.title || values.content || file);
  // 작성 중에 다른 곳으로 옮기면 경고한다
  useUnsavedChangesRegistration(isCreateNoticeOpen && isDirty);

  const handleCancel = () => {
    if (isDirty) {
      return setPopupType("cancel-warn");
    }
    setIsCreateNoticeOpen(false);
  };

  const handleSave = async () => {
    if (createNotice.isPending) return;
    if (!values.title) {
      focusNoticeEditor();
      return setPopupType("no-title");
    }

    if (!values.content) {
      focusNoticeEditor("content");
      return setPopupType("no-content");
    }

    try {
      const attachment = file ? await readFileAsBase64(file) : undefined;
      const response = await createNotice.mutateAsync({
        ntcCd,
        titDesc: values.title,
        subjDesc: values.content,
        file_Nm: file?.name,
        ntc_File: attachment,
      });
      const ntcNo = response?.data?.ntcNo;
      // 순번·날짜는 목록 재조회에서 온다 — 상세는 번호와 제목만 쓴다
      if (ntcNo) {
        savedNoticeRef.current = {
          rn: 0,
          ntcNo,
          titDesc: values.title,
          creDt: "",
        };
      }
      resetFields();
      setIsCreateNoticeOpen(false);
      setPopupType("confirm");
    } catch (error) {
      toast.error(extractApiErrorMessage(error, "저장에 실패했습니다."));
    }
  };

  // VER.3: 리본 등록 — 대기(미작성) 상태: 추가/인쇄 활성, 작성 중: 저장만 활성.
  // 수정/삭제는 이 화면에 해당 기능이 없어 비활성 (UI GUIDE 03. Ribbon)
  useRegisterRibbon([
    {
      key: "add",
      onClick: () => {
        setIsCreateNoticeOpen(true);
        focusNoticeEditor();
      },
      disabled: isCreateNoticeOpen,
    },
    { key: "delete", onClick: () => {}, disabled: true },
    { key: "edit", onClick: () => {}, disabled: true },
    {
      key: "print",
      onClick: () => window.print(),
      disabled: isCreateNoticeOpen,
    },
    {
      key: "save",
      onClick: () => void handleSave(),
      disabled: !isCreateNoticeOpen || createNotice.isPending,
    },
  ]);

  const resetFields = () => {
    setValues({ title: "", content: "" });
    setFile(null);
  };

  const changePopupType = (type: PopupType) => {
    setPopupType(type);
    const saved = savedNoticeRef.current;
    if (type === "initial" && saved) {
      savedNoticeRef.current = null;
      setSelectedNotice(saved);
    }
  };

  /*
   * 작성 폼 — 시안 [1000] 공지사항 수정 (7095:73109) 과 같은 `상세정보` 패널 (공통 BoardForm).
   * 예전에는 제목 입력 · 에디터 · 기본 파일 입력칸이 세로로 놓였고, 아래에
   * `작성자: 관리자 · 등록일: 2025-09-22 09:20` 이 고정 글자로 박혀 있었다.
   * 작성자·등록일은 저장 뒤 상세에서 서버 값으로 보인다.
   */
  if (isCreateNoticeOpen) {
    return (
      <div className="notice-details panel">
        <PanelHeader title="상세정보">
          <Button className="notice-details__cancel-btn" onClick={handleCancel}>
            취소
          </Button>
        </PanelHeader>
        {/* 첨부파일 — API 가 파일명(file_Nm)과 내용(ntc_File)을 따로 받는다 */}
        <BoardForm
          title={values.title}
          content={values.content}
          onTitleChange={(title) => setValues({ ...values, title })}
          onContentChange={(content) => setValues({ ...values, content })}
          fileName={file?.name}
          onFilePick={setFile}
          onFileRemove={() => setFile(null)}
        />
        <PopupInitializer
          type={popupType}
          changeType={changePopupType}
          resetFields={resetFields}
        />
      </div>
    );
  }

  // 선택도 작성도 아닐 때 — 상세정보 표를 값 없이 그린다 (유진선 2026-10-27).
  // 예전에는 "목록에서 항목을 선택해 주세요." 안내였다 (2026-08-07)
  return (
    <div className="notice-details panel">
      <PanelHeader title="상세정보" />
      <BoardDetailView />
      <PopupInitializer
        type={popupType}
        changeType={changePopupType}
        resetFields={resetFields}
      />
    </div>
  );
};
