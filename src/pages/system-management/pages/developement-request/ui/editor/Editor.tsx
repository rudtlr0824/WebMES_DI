import "../detail/details.scss";
import { useCreateDevelopmentStore } from "@/features/development/create";
import {
  useUpdateDevelopmentStore,
  type Development,
} from "@/features/development/update/model";
import {
  BoardForm,
  Button,
  PanelHeader,
  readFileAsBase64,
} from "@/shared";
import { DevelopmentRequestEmpty } from "../detail/Details";
import { useRegisterRibbon } from "@/features/ribbon";
import type { PopupType } from "@/pages/system-management/pages/announcement/ui/notice-editor/types";
import { PopupInitializer } from "./PopupInitializer";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import { useCreateRequest } from "@/entities/request/api/queries";
import { extractApiErrorMessage } from "@/shared/lib";
import { focusRequestEditor } from "./focus";

export const DevelopementRequestEditor = () => {
  const { isCreateDevelopmentOpen, setIsCreateDevelopmentOpen } =
    useCreateDevelopmentStore();

  const { setSelectedDevelopment } = useUpdateDevelopmentStore();

  const [popupType, setPopupType] = useState<PopupType>("initial");
  /**
   * 방금 저장한 요청 — `저장되었습니다.` 팝업을 닫으면 목록에서 고르고 상세를
   * 연다 (B6). 팝업이 이 편집기 안에 있어 바로 상세로 바꾸면 팝업이 함께
   * 사라지므로 닫힌 뒤에 연다.
   */
  const savedRequestRef = useRef<Development | null>(null);

  const [values, setValues] = useState({ title: "", content: "" });
  const [file, setFile] = useState<File | null>(null);

  const createRequest = useCreateRequest();

  const isDirty = Boolean(values.title || values.content || file);
  useUnsavedChangesRegistration(isCreateDevelopmentOpen && isDirty);

  const handleCancel = () => {
    if (isDirty) {
      return setPopupType("cancel-warn");
    }
    setIsCreateDevelopmentOpen(false);
  };

  /** 저장은 검증만 하고 끝나서 아무 데도 보내지 않았다 — POST /sys/request 로 보낸다 */
  const handleSave = async () => {
    if (createRequest.isPending) return;
    if (!values.title) {
      focusRequestEditor();
      return setPopupType("no-title");
    }

    if (!values.content) {
      focusRequestEditor("content");
      return setPopupType("no-content");
    }

    try {
      // 첨부파일 — `RqstInsertRequest` 가 파일명(fileNm)과 내용(ntcFile, base64)을 받는다.
      // 예전 작성 폼에는 파일 칸이 없어 보내지 못했다
      const attachment = file ? await readFileAsBase64(file) : undefined;
      const response = await createRequest.mutateAsync({
        titDesc: values.title,
        subjDesc: values.content,
        fileNm: file?.name,
        ntcFile: attachment,
      });
      const ntcNo = response?.data?.ntcNo;
      // 순번·상태·날짜는 목록 재조회에서 온다 — 상세는 번호와 제목만 쓴다
      if (ntcNo) {
        savedRequestRef.current = {
          rn: 0,
          ntcStsCd: "",
          ntcNo,
          titDesc: values.title,
          creDt: "",
        };
      }
      resetFields();
      setIsCreateDevelopmentOpen(false);
      setPopupType("confirm");
    } catch (error) {
      toast.error(extractApiErrorMessage(error, "저장에 실패했습니다."));
    }
  };

  // VER.3: 리본 등록 — 대기 상태: 추가/인쇄 활성, 작성 중: 저장만 활성.
  // 이 화면에는 삭제 기능이 없어 숨김 (UI GUIDE 03. Ribbon)
  useRegisterRibbon([
    {
      key: "add",
      onClick: () => {
        setIsCreateDevelopmentOpen(true);
        focusRequestEditor();
      },
      disabled: isCreateDevelopmentOpen,
    },
    { key: "delete", onClick: () => {}, hidden: true },
    { key: "edit", onClick: () => {}, disabled: true },
    {
      key: "print",
      onClick: () => window.print(),
      disabled: isCreateDevelopmentOpen,
    },
    {
      key: "save",
      onClick: () => void handleSave(),
      disabled: !isCreateDevelopmentOpen || createRequest.isPending,
    },
  ]);

  const resetFields = () => {
    setValues({ title: "", content: "" });
    setFile(null);
  };

  const changePopupType = (type: PopupType) => {
    setPopupType(type);
    const saved = savedRequestRef.current;
    if (type === "initial" && saved) {
      savedRequestRef.current = null;
      setSelectedDevelopment(saved);
    }
  };

  /*
   * 작성 폼 — [1000] 공지사항 수정 시안 (7095:73109) 과 같은 `상세정보` 패널 + 공통 BoardForm.
   * 예전에는 제목 입력 · 에디터가 세로로 놓이고 아래에 `작성자: 관리자 ·
   * 등록일: 2025-09-22 09:20` 이 고정 글자로 박혀 있었다. 작성자·등록일은 저장 뒤
   * 상세에서 서버 값으로 보인다.
   */
  if (isCreateDevelopmentOpen) {
    return (
      <div className="development-details__wrapper">
        <div className="development-details development-details--create panel">
          <PanelHeader title="상세정보">
            <Button
              className="development-details__cancel-btn"
              onClick={handleCancel}
            >
              취소
            </Button>
          </PanelHeader>
          <BoardForm
            title={values.title}
            content={values.content}
            onTitleChange={(title) => setValues({ ...values, title })}
            onContentChange={(content) => setValues({ ...values, content })}
            fileName={file?.name}
            onFilePick={setFile}
            onFileRemove={() => setFile(null)}
          />
        </div>
        <PopupInitializer
          type={popupType}
          changeType={changePopupType}
          resetFields={resetFields}
        />
      </div>
    );
  }

  // 선택도 작성도 아닐 때 — 상세정보 · 답변을 값 없이 그린다 (유진선 2026-10-27).
  // 예전에는 "목록에서 항목을 선택해 주세요." 안내였다 (2026-08-07)
  return (
    <DevelopmentRequestEmpty>
      <PopupInitializer
        type={popupType}
        changeType={changePopupType}
        resetFields={resetFields}
      />
    </DevelopmentRequestEmpty>
  );
};
