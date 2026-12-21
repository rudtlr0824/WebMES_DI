import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useAgentStore } from "../model/store";
import { formatDayTime } from "../model/format";
import type { ChatMessage, Conversation } from "../model/types";
import { exportAnswerToExcel } from "../lib/export-answer";
import { Markdown } from "./Markdown";
import { ResultTable } from "./ResultTable";
import { ChatInput } from "./ChatInput";
import CopyIcon from "../assets/copy-12.svg?react";
import RestartIcon from "../assets/restart-12.svg?react";
import DownloadIcon from "../assets/download-12.svg?react";
import ArrowDownIcon from "../assets/arrow-down-18.svg?react";

/** 맨 아래에서 이만큼 위로 올라가면 `맨 아래로` 버튼을 보인다 */
const BOTTOM_GAP = 80;

const UserMessage = ({ message }: { message: ChatMessage }) => (
  <div className="agent-message agent-message--user">
    <p className="agent-message__bubble">{message.content}</p>
  </div>
);

/** 답변을 기다리는 동안 — 시안 7204:74132 점 세 개, 옆에 서버가 알려 준 처리 상태 */
const TypingDots = ({ status }: { status?: string }) => (
  <div
    className="agent-message agent-message--typing"
    aria-label="답변 작성 중"
  >
    <span />
    <span />
    <span />
    {status && <em className="agent-message__status">{status}</em>}
  </div>
);

const AssistantMessage = ({ message }: { message: ChatMessage }) => {
  const regenerate = useAgentStore((s) => s.regenerate);
  const isPending = useAgentStore((s) => s.pendingId !== null);
  const hasAnswer = Boolean(message.content || message.tables?.length);

  // 첫 글자가 오기 전 — 점 세 개만
  if (message.streaming && !hasAnswer)
    return <TypingDots status={message.status} />;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      toast.success("복사되었습니다.");
    } catch {
      toast.error("복사하지 못했습니다.");
    }
  };

  return (
    <div className="agent-message agent-message--assistant">
      {message.content && <Markdown content={message.content} />}
      {message.tables?.map((table, index) => (
        <ResultTable key={table.id ?? index} table={table} />
      ))}
      {message.proposals?.map((proposal, index) => (
        <p key={index} className="agent-message__proposal">
          {proposal}
        </p>
      ))}
      {/* 실행한 SQL — 명세 6 · 7 은 보이라고 하지만 시안에 자리가 없어 접어 둔다 */}
      {message.sql && message.sql.length > 0 && (
        <details className="agent-message__sql">
          <summary>SQL {message.sql.length}건</summary>
          {message.sql.map((item, index) => (
            <pre key={item.id ?? index}>{item.sql}</pre>
          ))}
        </details>
      )}
      {message.error && <p className="agent-message__error">{message.error}</p>}
      {message.streaming ? (
        <TypingDots status={message.status} />
      ) : (
        hasAnswer && (
          /* 시안 7204:74107 — 복사 · 다시 실행 · 엑셀 생성 (12px, 아이콘 12, 사이 8) */
          <div className="agent-message__actions">
            <button
              type="button"
              className="agent-message__action"
              onClick={() => void copy()}
            >
              복사
              <CopyIcon />
            </button>
            <button
              type="button"
              className="agent-message__action"
              disabled={isPending}
              onClick={() => void regenerate(message.id)}
            >
              다시 실행
              <RestartIcon />
            </button>
            <button
              type="button"
              className="agent-message__action"
              onClick={() =>
                void exportAnswerToExcel(message.content, message.tables)
              }
            >
              엑셀 생성
              <DownloadIcon />
            </button>
          </div>
        )
      )}
    </div>
  );
};

/**
 * 대화 — 시안 7204:74095: 976 기둥 가운데, 맨 위 대화 시각, 질문·답변 사이 40,
 * 아래 입력칸 976×56 (위와 32 떨어짐). 대화가 화면을 넘으면 안에서 스크롤하고,
 * 위로 올려 보고 있으면 `맨 아래로` 버튼(7204:74318)이 뜬다.
 */
export const ChatView = ({ conversation }: { conversation: Conversation }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const lastMessage = conversation.messages.at(-1);

  const scrollToBottom = (behavior: ScrollBehavior = "auto") => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior });
  };

  // 다른 대화를 열거나 새 말이 붙으면 맨 아래를 보여 준다
  useEffect(() => {
    scrollToBottom();
  }, [conversation.id, conversation.messages.length]);

  // 답이 흘러 들어오는 동안은 맨 아래에 있을 때만 따라 내려간다 — 위를 읽고 있으면 두고
  const streamedLength = lastMessage?.streaming
    ? lastMessage.content.length
    : 0;
  useEffect(() => {
    if (isAtBottom) scrollToBottom();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 글이 늘 때만
  }, [streamedLength]);

  return (
    <div className="agent-chat">
      <div
        ref={scrollRef}
        className="agent-chat__scroll"
        onScroll={(e) => {
          const el = e.currentTarget;
          setIsAtBottom(
            el.scrollHeight - el.scrollTop - el.clientHeight < BOTTOM_GAP,
          );
        }}
      >
        <div className="agent-chat__column">
          <p className="agent-chat__date">
            {formatDayTime(conversation.createdAt)}
          </p>
          <div className="agent-chat__messages">
            {conversation.loading && conversation.messages.length === 0 && (
              <p className="agent-chat__loading">대화를 불러오는 중입니다...</p>
            )}
            {conversation.messages.map((message) =>
              message.role === "user" ? (
                <UserMessage key={message.id} message={message} />
              ) : (
                <AssistantMessage key={message.id} message={message} />
              ),
            )}
          </div>
        </div>
      </div>
      <div className="agent-chat__dock">
        {!isAtBottom && (
          <button
            type="button"
            className="agent-chat__to-bottom"
            aria-label="맨 아래로"
            onClick={() => scrollToBottom("smooth")}
          >
            <ArrowDownIcon />
          </button>
        )}
        {/* 빈 화면에서 첫 질문을 보내면 그 입력칸이 사라진다 — 이어서 쓸 수 있게 커서를 옮긴다 */}
        <ChatInput variant="dock" autoFocus />
      </div>
    </div>
  );
};
