import { useLayoutEffect, useRef, useState } from "react";
import { useAgentStore } from "../model/store";
import SendIcon from "../assets/send-18.svg?react";

/** 여러 줄을 쓰면 늘어나다가 이 높이에서 멈추고 안에서 스크롤 (6줄) */
const MAX_TEXT_HEIGHT = 114;

type ChatInputProps = {
  /** hero — 빈 화면 가운데 660 칸 (7204:73958) · dock — 대화 아래 976 칸 (7204:74136) */
  variant: "hero" | "dock";
  placeholder?: string;
  autoFocus?: boolean;
};

/**
 * 질문 입력칸. Enter 로 보내고 Shift+Enter 로 줄을 바꾼다.
 * 한글 조합 중의 Enter 는 글자 확정이라 보내지 않는다 (isComposing).
 */
export const ChatInput = ({
  variant,
  placeholder,
  autoFocus,
}: ChatInputProps) => {
  const ask = useAgentStore((s) => s.ask);
  const isPending = useAgentStore((s) => s.pendingId !== null);
  const [value, setValue] = useState("");
  const textRef = useRef<HTMLTextAreaElement>(null);
  const canSend = value.trim() !== "" && !isPending;

  // 글 길이에 맞춰 칸 높이를 늘린다
  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_TEXT_HEIGHT)}px`;
  }, [value]);

  const submit = () => {
    if (!canSend) return;
    void ask(value);
    setValue("");
  };

  return (
    <form
      className={`agent-input agent-input--${variant}`}
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <textarea
        ref={textRef}
        className="agent-input__text"
        rows={1}
        value={value}
        placeholder={placeholder}
        aria-label="질문 입력"
        autoFocus={autoFocus}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) {
            return;
          }
          e.preventDefault();
          submit();
        }}
      />
      <button
        type="submit"
        className={`agent-input__send${canSend ? " is-ready" : ""}`}
        disabled={!canSend}
        aria-label="보내기"
      >
        <SendIcon />
      </button>
    </form>
  );
};
