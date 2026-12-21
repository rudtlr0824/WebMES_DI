import { ChatInput } from "./ChatInput";

/** 새 채팅 — 시안 7204:73954: 안내 두 줄 + 660 입력칸 (사이 42) */
export const EmptyState = () => (
  <div className="agent-empty">
    <div className="agent-empty__block">
      <div className="agent-empty__intro">
        <h3 className="agent-empty__title">무엇을 도와드릴까요?</h3>
        <p className="agent-empty__desc">
          생산, 영업, 재고, 품질 업무를 AI챗봇에게 물어보세요.
        </p>
      </div>
      <ChatInput
        variant="hero"
        placeholder="매달 1일 8시에 전월 대비 30% 빠진 거래처 알려줘"
        autoFocus
      />
    </div>
  </div>
);
