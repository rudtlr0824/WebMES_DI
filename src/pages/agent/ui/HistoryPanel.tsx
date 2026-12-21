import { useState } from "react";
import { ConfirmPopup } from "@/shared";
import { Close16Icon } from "@/shared/assets/images/icons";
import EditIcon from "../assets/edit-16.svg?react";
import DeleteIcon from "../assets/delete-16.svg?react";
import { useAgentStore } from "../model/store";
import { formatHistoryTime } from "../model/format";
import type { Conversation } from "../model/types";

/**
 * 최근 기록 — 시안 7204:74322: 오른쪽 288, 머리 42 (`최근 기록` 12/500 + 닫기 16),
 * 항목은 이름 14/500 + 시각 12. 지금 보고 있는 대화는 옅은 파랑 바탕.
 * 항목 오른쪽 수정 · 삭제 (시안 7306:76169, 유진선 2026-10-21 "제목 수정 및 삭제 기능 추가") —
 * 지금 보는 대화와 마우스를 올린 항목에만 보인다. 삭제는 서버 대화도 지우고, 이름 수정은
 * 화면에서만 바꾼다 (김진기 2026-10-28: UI 는 두되 서버에 요청하지 않는다).
 */
export const HistoryPanel = () => {
  const conversations = useAgentStore((s) => s.conversations);
  const listStatus = useAgentStore((s) => s.listStatus);
  const loadConversations = useAgentStore((s) => s.loadConversations);
  const activeId = useAgentStore((s) => s.activeId);
  const closeHistory = useAgentStore((s) => s.closeHistory);
  const deleteConversation = useAgentStore((s) => s.deleteConversation);
  const [deleteTarget, setDeleteTarget] = useState<Conversation | null>(null);

  return (
    <aside className="agent-history" aria-label="최근 기록">
      <div className="agent-history__header">
        <span className="agent-history__heading">최근 기록</span>
        <button
          type="button"
          className="agent-history__close"
          aria-label="닫기"
          onClick={closeHistory}
        >
          <Close16Icon />
        </button>
      </div>
      <ul className="agent-history__list">
        {conversations.length === 0 && (
          <li className="agent-history__notice">
            {listStatus === "loading" && "기록을 불러오는 중입니다..."}
            {listStatus === "ready" && "기록이 없습니다."}
            {listStatus === "error" && (
              <>
                기록을 불러오지 못했습니다.
                <button
                  type="button"
                  className="agent-history__retry"
                  onClick={() => void loadConversations()}
                >
                  다시 시도
                </button>
              </>
            )}
          </li>
        )}
        {conversations.map((c) => (
          <HistoryRow
            key={c.id}
            conversation={c}
            isActive={c.id === activeId}
            onDelete={() => setDeleteTarget(c)}
          />
        ))}
      </ul>
      <ConfirmPopup
        isOpen={deleteTarget !== null}
        text="선택한 기록을 삭제하시겠습니까?"
        okText="삭제"
        cancelText="취소"
        btnCount="double"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) void deleteConversation(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </aside>
  );
};

type HistoryRowProps = {
  conversation: Conversation;
  isActive: boolean;
  onDelete: () => void;
};

/** 기록 한 줄 — 누르면 그 대화를 연다. 수정을 누르면 이름 자리에서 바로 고친다 */
const HistoryRow = ({ conversation, isActive, onDelete }: HistoryRowProps) => {
  const openConversation = useAgentStore((s) => s.openConversation);
  const renameConversation = useAgentStore((s) => s.renameConversation);
  const [draft, setDraft] = useState<string | null>(null);
  const isEditing = draft !== null;
  const time = formatHistoryTime(conversation.createdAt);

  // Enter · 포커스를 옮기면 저장, Esc 는 취소. 비우면 원래 이름으로 둔다
  const finishEdit = (save: boolean) => {
    if (save && draft !== null) renameConversation(conversation.id, draft);
    setDraft(null);
  };

  return (
    <li
      className={[
        "agent-history__row",
        isActive ? "is-active" : "",
        isEditing ? "is-editing" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {isEditing ? (
        <div className="agent-history__item">
          <input
            className="agent-history__title-input"
            value={draft}
            autoFocus
            aria-label="기록 이름"
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => finishEdit(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter") finishEdit(true);
              if (e.key === "Escape") finishEdit(false);
            }}
          />
          <span className="agent-history__time">{time}</span>
        </div>
      ) : (
        <button
          type="button"
          className="agent-history__item"
          title={conversation.title}
          onClick={() => void openConversation(conversation.id)}
        >
          <span className="agent-history__title">{conversation.title}</span>
          <span className="agent-history__time">{time}</span>
        </button>
      )}
      {!isEditing && (
        <div className="agent-history__actions">
          <button
            type="button"
            className="agent-history__action"
            title="수정"
            aria-label="이름 수정"
            onClick={() => setDraft(conversation.title)}
          >
            <EditIcon />
          </button>
          <button
            type="button"
            className="agent-history__action"
            title="삭제"
            aria-label="기록 삭제"
            onClick={onDelete}
          >
            <DeleteIcon />
          </button>
        </div>
      )}
    </li>
  );
};
