import { useAgentStore } from "../model/store";

/**
 * 화면 머리 — 시안 7204:74083: 리본 자리(88, #434A4F)에 제목 · 설명,
 * 오른쪽에 `새 채팅` · `기록` 버튼 (리본 버튼과 같은 그라데이션).
 */
export const AgentHeader = () => {
  const newChat = useAgentStore((s) => s.newChat);
  const toggleHistory = useAgentStore((s) => s.toggleHistory);
  const isHistoryOpen = useAgentStore((s) => s.isHistoryOpen);

  return (
    <div className="agent-header">
      <div className="agent-header__info">
        <h2 className="agent-header__title">에이전트</h2>
        <p className="agent-header__desc">
          업무에 필요한 정보를 빠르게 확인하세요.
        </p>
      </div>
      <div className="agent-header__actions">
        <button type="button" className="agent-header__btn" onClick={newChat}>
          새 채팅
        </button>
        <button
          type="button"
          className={`agent-header__btn${isHistoryOpen ? " is-active" : ""}`}
          aria-pressed={isHistoryOpen}
          onClick={toggleHistory}
        >
          기록
        </button>
      </div>
    </div>
  );
};
