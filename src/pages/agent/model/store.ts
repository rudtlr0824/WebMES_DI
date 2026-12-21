import { create } from "zustand";
import { toast } from "sonner";
import {
  AgentApiError,
  NETWORK_ERROR,
  createSession,
  deleteSession,
  getSessionDetail,
  getSessions,
  streamMessage,
} from "../api/agent-api";
import { applyEvent, toConversation, toMessages } from "./map";
import type { ChatMessage, Conversation } from "./types";

/** 질문 길이 — 공백 아닌 글자 1~2000 (명세 5) */
const MAX_QUESTION_LENGTH = 2000;

/** 서버 대화를 만들기 전(또는 만들지 못한) 대화의 id 앞머리 */
const LOCAL_PREFIX = "local-";
const isLocalId = (id: string) => id.startsWith(LOCAL_PREFIX);

const newId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const now = () => new Date().toISOString();

const errorMessage = (error: unknown) =>
  error instanceof AgentApiError ? error.message : NETWORK_ERROR;

type ListStatus = "idle" | "loading" | "ready" | "error";

type AgentStore = {
  /** 최근 기록 — 최근 것이 위 */
  conversations: Conversation[];
  /** 최근 기록을 서버에서 받아 온 상태 */
  listStatus: ListStatus;
  /** 지금 보고 있는 대화. null 이면 새 채팅(빈 화면) */
  activeId: string | null;
  isHistoryOpen: boolean;
  /** 답변을 기다리는 대화 — 그동안 입력·다시 실행을 막는다 */
  pendingId: string | null;
  /**
   * 화면에서만 고친 기록 이름 — 김진기 2026-10-28: 이름 변경은 UI 만 두고 서버에
   * 요청하지 않는다. 기록을 다시 받아도 이 이름을 덮어쓴다 (새로고침하면 사라진다)
   */
  localTitles: Record<string, string>;
  /** 최근 기록을 서버에서 받는다 */
  loadConversations: () => Promise<void>;
  newChat: () => void;
  openConversation: (id: string) => Promise<void>;
  toggleHistory: () => void;
  closeHistory: () => void;
  ask: (question: string) => Promise<void>;
  /** 답변 하나를 같은 질문으로 다시 받는다 — 서버 대화에 질문이 한 번 더 남는다 */
  regenerate: (answerId: string) => Promise<void>;
  /** 최근 기록 이름 고치기 — 빈 이름이면 그대로 둔다 */
  renameConversation: (id: string, title: string) => void;
  /** 최근 기록 지우기 — 보고 있던 대화면 빈 화면(새 채팅)으로 돌아간다 */
  deleteConversation: (id: string) => Promise<void>;
};

/**
 * 에이전트 화면 상태. 탭을 옮겨도 대화가 남도록 페이지 밖(전역 스토어)에 둔다.
 * 대화와 메시지는 에이전트 서버에 남는다 (김진기 2026-10-28: 당분간 에이전트 서버에
 * 저장하고, 나중에 인증 · 대화 내역을 백엔드로 옮긴다) — 키 하나를 쓰므로 MES 사용자
 * 모두 같은 기록을 본다.
 */
export const useAgentStore = create<AgentStore>((set, get) => {
  const updateConversation = (
    id: string,
    update: (c: Conversation) => Conversation,
  ) =>
    set((s) => ({
      conversations: s.conversations.map((c) => (c.id === id ? update(c) : c)),
    }));

  const appendMessage = (id: string, message: ChatMessage) =>
    updateConversation(id, (c) => ({
      ...c,
      messages: [...c.messages, message],
    }));

  /** 메시지를 서버에서 다시 받는다 */
  const fetchMessages = async (id: string) => {
    updateConversation(id, (c) => ({ ...c, loading: true }));
    try {
      const detail = await getSessionDetail(id);
      updateConversation(id, (c) => ({
        ...c,
        messages: toMessages(detail),
        loaded: true,
        loading: false,
      }));
    } catch (error) {
      updateConversation(id, (c) => ({ ...c, loading: false }));
      toast.error(errorMessage(error));
    }
  };

  /**
   * 질문을 보낼 서버 대화 id — 빈 화면이거나 아직 서버에 없는 대화면 새로 만든다.
   * 만드는 동안 질문은 화면에 먼저 보인다 (임시 id). 실패하면 null
   */
  const ensureSession = async (localId: string, question: string) => {
    try {
      const session = await createSession(question);
      const created = toConversation(session);
      set((s) => ({
        conversations: s.conversations.map((c) =>
          c.id === localId
            ? { ...c, id: created.id, createdAt: created.createdAt }
            : c,
        ),
        activeId: s.activeId === localId ? created.id : s.activeId,
        pendingId: s.pendingId === localId ? created.id : s.pendingId,
      }));
      return created.id;
    } catch (error) {
      appendMessage(localId, {
        id: newId(),
        role: "assistant",
        content: "",
        createdAt: now(),
        error: errorMessage(error),
      });
      return null;
    }
  };

  /** 답변을 SSE 로 받아 토큰마다 화면에 붙인다 (명세 6) */
  const answer = async (conversationId: string, question: string) => {
    const replyId = newId();
    appendMessage(conversationId, {
      id: replyId,
      role: "assistant",
      content: "",
      createdAt: now(),
      streaming: true,
    });
    const updateReply = (update: (m: ChatMessage) => ChatMessage) =>
      updateConversation(conversationId, (c) => ({
        ...c,
        messages: c.messages.map((m) => (m.id === replyId ? update(m) : m)),
      }));

    try {
      await streamMessage(conversationId, question, (event) =>
        updateReply((m) => applyEvent(m, event)),
      );
      // done 없이 끝난 스트림 — 받은 데까지로 마친다
      updateReply((m) =>
        m.streaming
          ? {
              ...m,
              streaming: false,
              status: undefined,
              ...(m.content || m.tables?.length
                ? {}
                : { error: "답변을 받지 못했습니다." }),
            }
          : m,
      );
    } catch (error) {
      updateReply((m) => ({
        ...m,
        streaming: false,
        status: undefined,
        error: errorMessage(error),
      }));
      // 연결이 끊겨도 서버는 질문 · 답을 저장했을 수 있다 (명세 9) — 다시 열면 서버 기록으로 맞춘다
      updateConversation(conversationId, (c) => ({ ...c, loaded: false }));
    }
  };

  return {
    conversations: [],
    listStatus: "idle",
    activeId: null,
    isHistoryOpen: false,
    pendingId: null,
    localTitles: {},

    loadConversations: async () => {
      if (get().listStatus === "loading") return;
      set({ listStatus: "loading" });
      try {
        const sessions = await getSessions();
        set((s) => {
          // 이미 받아 둔 메시지와 아직 서버에 없는 대화는 남긴다
          const known = new Map(s.conversations.map((c) => [c.id, c]));
          const fromServer = sessions.map((session) => {
            const fresh = toConversation(session);
            const prev = known.get(fresh.id);
            return {
              ...(prev ?? fresh),
              title: s.localTitles[fresh.id] ?? fresh.title,
              createdAt: fresh.createdAt,
            };
          });
          const localOnly = s.conversations.filter((c) => isLocalId(c.id));
          return {
            conversations: [...localOnly, ...fromServer],
            listStatus: "ready",
          };
        });
      } catch (error) {
        set({ listStatus: "error" });
        toast.error(errorMessage(error));
      }
    },

    newChat: () => set({ activeId: null }),

    openConversation: async (id) => {
      set({ activeId: id });
      const conversation = get().conversations.find((c) => c.id === id);
      if (!conversation || conversation.loaded || conversation.loading) return;
      if (isLocalId(id)) return;
      await fetchMessages(id);
    },

    toggleHistory: () => set((s) => ({ isHistoryOpen: !s.isHistoryOpen })),

    closeHistory: () => set({ isHistoryOpen: false }),

    ask: async (raw) => {
      const question = raw.trim();
      if (!question || get().pendingId) return;
      if (question.length > MAX_QUESTION_LENGTH) {
        toast.error(`질문은 ${MAX_QUESTION_LENGTH}자까지 보낼 수 있습니다.`);
        return;
      }
      const message: ChatMessage = {
        id: newId(),
        role: "user",
        content: question,
        createdAt: now(),
      };

      let conversationId = get().activeId;
      if (conversationId) {
        appendMessage(conversationId, message);
      } else {
        // 빈 화면에서 첫 질문 — 대화를 최근 기록 맨 위에 먼저 보이고 서버에 만든다
        conversationId = `${LOCAL_PREFIX}${newId()}`;
        const conversation: Conversation = {
          id: conversationId,
          title: question,
          createdAt: message.createdAt,
          messages: [message],
          loaded: true,
        };
        set((s) => ({
          conversations: [conversation, ...s.conversations],
          activeId: conversation.id,
        }));
      }
      set({ pendingId: conversationId });

      try {
        if (isLocalId(conversationId)) {
          const sessionId = await ensureSession(conversationId, question);
          if (!sessionId) return;
          conversationId = sessionId;
        }
        await answer(conversationId, question);
      } finally {
        set({ pendingId: null });
      }
    },

    regenerate: async (answerId) => {
      const { activeId, conversations, pendingId } = get();
      if (!activeId || pendingId) return;
      const conversation = conversations.find((c) => c.id === activeId);
      if (!conversation) return;
      const index = conversation.messages.findIndex((m) => m.id === answerId);
      const question = conversation.messages
        .slice(0, index)
        .reverse()
        .find((m) => m.role === "user");
      if (index < 0 || !question) return;
      // 서버 대화에서는 답 하나만 지울 수 없다 — 같은 질문을 이어서 다시 묻는다
      await get().ask(question.content);
    },

    renameConversation: (id, raw) => {
      const title = raw.trim();
      if (!title) return;
      set((s) => ({ localTitles: { ...s.localTitles, [id]: title } }));
      updateConversation(id, (c) => ({ ...c, title }));
    },

    deleteConversation: async (id) => {
      const remove = () =>
        set((s) => ({
          conversations: s.conversations.filter((c) => c.id !== id),
          activeId: s.activeId === id ? null : s.activeId,
        }));
      if (isLocalId(id)) {
        remove();
        return;
      }
      try {
        await deleteSession(id);
        remove();
      } catch (error) {
        toast.error(
          error instanceof AgentApiError && error.status === 409
            ? "답변을 처리하는 중에는 삭제할 수 없습니다. 잠시 후 다시 시도해 주세요."
            : errorMessage(error),
        );
      }
    },
  };
});
