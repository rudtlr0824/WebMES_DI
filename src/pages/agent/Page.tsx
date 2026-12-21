import { useEffect } from "react";
import { useAgentStore } from "./model/store";
import { AgentHeader } from "./ui/AgentHeader";
import { EmptyState } from "./ui/EmptyState";
import { ChatView } from "./ui/ChatView";
import { HistoryPanel } from "./ui/HistoryPanel";
import "./styles.scss";

/**
 * 에이전트 — 머리(제목 · 새 채팅 · 기록) 아래, 새 채팅이면 가운데 안내와 입력칸,
 * 대화 중이면 대화와 아래 입력칸. `기록` 을 누르면 오른쪽에 최근 기록이 열린다.
 * 대화는 에이전트 서버 API 로 주고받는다 (api/agent-api.ts).
 */
export const AgentPage = () => {
  const conversation = useAgentStore(
    (s) => s.conversations.find((c) => c.id === s.activeId) ?? null,
  );
  const isHistoryOpen = useAgentStore((s) => s.isHistoryOpen);
  const listStatus = useAgentStore((s) => s.listStatus);
  const loadConversations = useAgentStore((s) => s.loadConversations);

  // 최근 기록은 처음 들어올 때 한 번 받는다 — 탭을 옮겨 다녀도 스토어에 남는다
  useEffect(() => {
    if (listStatus === "idle") void loadConversations();
  }, [listStatus, loadConversations]);

  return (
    <div className="layout agent-page">
      <AgentHeader />
      <main className="agent-page__body">
        <section className="agent-page__main">
          {conversation ? (
            <ChatView conversation={conversation} />
          ) : (
            <EmptyState />
          )}
        </section>
        {isHistoryOpen && <HistoryPanel />}
      </main>
    </div>
  );
};
