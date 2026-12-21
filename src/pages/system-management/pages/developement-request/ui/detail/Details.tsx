import "./details.scss";
import { useCreateDevelopmentStore } from "@/features/development/create";
import { useUpdateDevelopmentStore } from "@/features/development/update/model";
import { useRegisterRibbon } from "@/features/ribbon";
import {
  useRequestDetail,
  useUpdateRequest,
  useUpdateRequestAnswer,
} from "@/entities/request/api/queries";
import { downloadRequestFile } from "@/entities/request/api/api.service";
import {
  BoardDetailView,
  BoardForm,
  Button,
  PanelHeader,
  ResizableLayout,
  type BoardFileChange,
} from "@/shared";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import type { PopupType } from "@/pages/system-management/pages/announcement/ui/notice-editor/types";
import { PopupInitializer } from "../editor/PopupInitializer";
import { focusFormField } from "@/shared/lib";
import { focusRequestEditor } from "../editor/focus";

export const DevelopmentRequestDetails = () => {
  const { setIsCreateDevelopmentOpen } = useCreateDevelopmentStore();
  const { selectedDevelopment, setSelectedDevelopment } =
    useUpdateDevelopmentStore();
  const { data: detail, isLoading } = useRequestDetail(
    selectedDevelopment?.ntcNo,
  );

  /**
   * 수정 모드 — 리본의 `수정` 은 예전에 빈 함수였다 (`onClick: () => {}`),
   * 그래서 눌러도 아무 일도 일어나지 않았다 (2026-09-28 지적).
   * 이제 제목과 내용을 그 자리에서 고쳐 `PUT /sys/request/{ntc_no}` 로 보낸다.
   *
   * 상태값(`ntcStsCd`)은 목록의 상태 칸에서 바꾼다 (Swagger `RqstUpdateRequest` 에
   * 2026-10 필드가 생겼다).
   *
   * 첨부파일 — 수정 중에 고르거나 뺀 것을 저장할 때 `POST`·`DELETE …/file` 로
   * 보낸다 (백엔드 안내 2026-10-15: PUT 은 제목·내용만, 파일은 따로).
   */
  const [isEditing, setIsEditing] = useState(false);
  const [values, setValues] = useState({ title: "", content: "" });
  const [fileChange, setFileChange] = useState<BoardFileChange | null>(null);
  const [popupType, setPopupType] = useState<PopupType>("initial");
  const updateRequest = useUpdateRequest();

  const originalTitle = selectedDevelopment?.titDesc ?? "";
  const originalContent = detail?.subjDesc ?? "";

  /**
   * 답변 — `ntcAnsDesc` 를 불러오고 `PUT …/answer` 로 저장한다 (2026-09-30 백엔드 추가).
   * VER.3 시안(7026:72934 · 7026:73247 · 7026:72613)은 답변을 세 상태로 나눈다:
   * 없음(안내문 + `작성`) → 작성 중(입력 + `저장`) → 저장됨(글 + `수정`).
   * 저장은 답변 패널 머리글의 `저장` 으로 한다 — 예전에는 리본 `저장` 하나였다 (2026-10-13 결정).
   */
  const [answer, setAnswer] = useState("");
  const [isAnswerEditing, setIsAnswerEditing] = useState(false);
  const answerInputRef = useRef<HTMLTextAreaElement>(null);
  const updateAnswer = useUpdateRequestAnswer();
  const originalAnswer = detail?.ntcAnsDesc ?? "";
  const hasAnswer = originalAnswer.trim() !== "";

  // 다른 글을 고르면 수정 중이던 상태는 끝난다
  useEffect(() => {
    setIsEditing(false);
    setIsAnswerEditing(false);
  }, [selectedDevelopment?.ntcNo]);

  // 글을 바꾸거나 저장 후 다시 불러오면 저장된 답변으로 맞춘다
  useEffect(() => {
    setAnswer(originalAnswer);
  }, [selectedDevelopment?.ntcNo, originalAnswer]);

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
  const isAnswerDirty = isAnswerEditing && answer !== originalAnswer;
  const isSaving = updateRequest.isPending || updateAnswer.isPending;
  useUnsavedChangesRegistration(isDirty || isAnswerDirty);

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
    const ntcNo = selectedDevelopment?.ntcNo;
    if (!ntcNo || isSaving) return;
    if (isEditing) {
      // 팝업을 닫으면 비어 있던 칸에 커서가 간다 (10-07 Q4)
      const details = () =>
        document.querySelector<HTMLElement>(".development-details");
      if (!values.title.trim()) {
        focusFormField(details);
        return setPopupType("no-title");
      }
      if (!values.content.trim()) {
        focusFormField(details, { selector: ".rich-text-editor" });
        return setPopupType("no-content");
      }
    }

    try {
      if (isEditing) {
        await updateRequest.mutateAsync({
          ntcNo,
          titDesc: values.title,
          subjDesc: values.content,
          file: fileChange,
          // 상태를 함께 보내지 않으면 지금 상태가 비워질 수 있어(목록에 상태 없는 글 3건, 2026-10-13)
          // 보고 있는 상태를 그대로 돌려보낸다
          ...(detail?.ntcStsCd ? { ntcStsCd: detail.ntcStsCd } : {}),
        });
        // 목록의 제목도 방금 고친 값으로 맞춘다 — 재조회 전까지 예전 제목이 남는다
        setSelectedDevelopment({
          ...selectedDevelopment,
          titDesc: values.title,
        });
        setIsEditing(false);
      }
      setPopupType("edit-confirm");
    } catch {
      toast.error("저장에 실패했습니다.");
    }
  };

  const startAnswer = () => {
    setAnswer(originalAnswer);
    setIsAnswerEditing(true);
    requestAnimationFrame(() => answerInputRef.current?.focus());
  };

  const saveAnswer = async () => {
    const ntcNo = selectedDevelopment?.ntcNo;
    if (!ntcNo || isSaving) return;
    try {
      await updateAnswer.mutateAsync({ ntcNo, ntcAnsDesc: answer });
      setIsAnswerEditing(false);
      setPopupType("edit-confirm");
    } catch {
      toast.error("저장에 실패했습니다.");
    }
  };

  // VER.3 리본 — 보기 모드: 추가/수정/인쇄, 수정 모드: 저장만.
  // 삭제는 이 화면에 기능이 없어 숨김 (UI GUIDE 03. Ribbon)
  useRegisterRibbon([
    {
      key: "add",
      onClick: () => {
        setIsCreateDevelopmentOpen(true);
        setSelectedDevelopment(null);
        focusRequestEditor();
      },
      disabled: isEditing,
    },
    { key: "delete", onClick: () => {}, hidden: true },
    {
      key: "edit",
      onClick: startEdit,
      disabled: isEditing || isLoading || !selectedDevelopment,
    },
    { key: "print", onClick: () => window.print(), disabled: isEditing },
    {
      key: "save",
      onClick: () => void handleSave(),
      // 답변은 답변 패널의 `저장` 으로 저장한다 — 리본 저장은 상세 수정만
      disabled: !isEditing || isSaving,
    },
  ]);

  const meta = (value?: string | null) => (isLoading ? "—" : (value ?? "—"));

  // VER.3 게시판 상세 — 이 화면의 VER.3 시안은 없어 [1800] 게시판 `상세정보`
  // (6010:183195) 를 [1000] 공지사항과 같은 `.board-detail` 표로 그린다:
  // [제목] / [작성자 · 등록일 · 수정일] / [첨부파일] / [내용]. 예전에는 제목 22px 굵게 ·
  // 회색 한 줄 · 안쪽 20 의 옛 모양이었다 (2026-10-12 결정).
  // 수정 모드는 [1000] 공지사항 수정 시안 (7095:73109) 과 같은 공통 BoardForm 이다
  // (이 화면에는 따로 그린 수정 시안이 없다, 2026-10-15).
  const requestDetails = (
    <div className="development-details panel">
      <PanelHeader title="상세정보">
        {isEditing && (
          <Button
            className="development-details__cancel-btn"
            onClick={cancelEdit}
          >
            취소
          </Button>
        )}
      </PanelHeader>
      {isEditing ? (
        /* 첨부파일 업로드·삭제 — 수정 API(RqstUpdateRequest)가 파일을 받지 않고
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
            selectedDevelopment
              ? (fileName) => downloadRequestFile(selectedDevelopment.ntcNo, fileName)
              : undefined
          }
          contentHtml={isLoading ? "" : originalContent}
        />
      )}
    </div>
  );

  // 답변 패널 — 시안 7026:73229 (없음) · 7026:73542 (작성 중) · 7026:72908 (저장됨).
  // 머리글: `답변` + 오른쪽 버튼 37×24 (`작성` → `저장` → `수정`).
  // 시안 머리글의 `작성자: … | 작성일: …` 은 API 에 답변 작성자·일시가 없어 아직 그리지 않는다
  // (상세조회 `RqstDetailItem` 에는 요청 글의 작성자·일시뿐 — 백엔드에 요청, 2026-10-13).
  const canAnswer = Boolean(selectedDevelopment) && !isLoading;
  const replyPanel = (
    <div className="development-reply panel">
      <PanelHeader title="답변" printable={false}>
        {canAnswer && (
          <button
            type="button"
            className="development-reply__header-btn"
            onClick={isAnswerEditing ? () => void saveAnswer() : startAnswer}
            disabled={isSaving}
          >
            {isAnswerEditing ? "저장" : hasAnswer ? "수정" : "작성"}
          </button>
        )}
      </PanelHeader>
      <div className="development-reply__body">
        {isAnswerEditing ? (
          <textarea
            ref={answerInputRef}
            className="development-reply__input"
            aria-label="답변"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
          />
        ) : hasAnswer ? (
          <p className="development-reply__text">{originalAnswer}</p>
        ) : (
          <div className="development-reply__empty">
            <p className="development-reply__placeholder">
              답변을 입력해주세요.
            </p>
            {canAnswer && (
              <button
                type="button"
                className="development-reply__write-btn"
                onClick={startAnswer}
              >
                작성
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="development-details__wrapper">
      <ResizableLayout
        axis="y"
        className="development-details__split"
        first={requestDetails}
        second={replyPanel}
        // 시안: 상세 670 · 사이 8 · 답변 218 (7026:73199). 높이가 달라도 같은 비율로 나눈다
        initialRatio={670 / 888}
        minFirstSize={220}
        minSecondSize={160}
      />
      <PopupInitializer
        type={popupType}
        changeType={setPopupType}
        resetFields={() => setIsEditing(false)}
      />
    </div>
  );
};

/**
 * 아무것도 고르지 않았을 때 — 상세정보 · 답변 두 패널을 값 없이 그린다 (유진선 2026-10-27
 * "항목을 선택하지 않아도 상세정보 폼을 표시하고, 값만 비워 주세요"). 크기 · 비율은 위 상세와 같다.
 * 작성 팝업이 편집기에 있어 편집기가 이 화면을 그린다 (리본도 편집기 것) — 팝업은 children
 */
export const DevelopmentRequestEmpty = ({ children }: { children?: ReactNode }) => (
  <div className="development-details__wrapper">
    <ResizableLayout
      axis="y"
      className="development-details__split"
      first={
        <div className="development-details panel">
          <PanelHeader title="상세정보" />
          <BoardDetailView />
        </div>
      }
      second={
        <div className="development-reply panel">
          <PanelHeader title="답변" printable={false} />
          <div className="development-reply__body" />
        </div>
      }
      initialRatio={670 / 888}
      minFirstSize={220}
      minSecondSize={160}
    />
    {children}
  </div>
);
