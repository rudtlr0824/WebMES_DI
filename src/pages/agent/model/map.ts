import type { SseEvent } from "../api/sse";
import type {
  AgentServerMessage,
  AgentSession,
  AgentSessionDetail,
} from "../api/agent-api";
import type { AgentSql, AgentTable, ChatMessage, Conversation } from "./types";

/**
 * 에이전트 서버 값 → 화면 값. 백엔드가 아직 바뀌는 중이라(명세 10) 모르는 모양은
 * 버리고 넘어간다 — 화면이 멈추지 않게.
 */

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

const text = (value: unknown) => (typeof value === "string" ? value : "");

const now = () => new Date().toISOString();

/* ---------- 대화 ---------- */

export const toConversation = (session: AgentSession): Conversation => ({
  id: session.id,
  title: text(session.title).trim() || "새 대화",
  createdAt: text(session.created_at) || text(session.updated_at) || now(),
  messages: [],
  loaded: false,
});

/* ---------- 표 · SQL · 제안 ---------- */

const columnName = (column: unknown, index: number) => {
  if (typeof column === "string") return column;
  if (isObject(column)) {
    return (
      text(column.name) ||
      text(column.label) ||
      text(column.key) ||
      `열${index + 1}`
    );
  }
  return `열${index + 1}`;
};

/** 표 하나 — 행이 배열이면 열 순서대로, 객체면 열 이름으로 (명세 7) */
const toTable = (value: unknown): AgentTable | null => {
  if (
    !isObject(value) ||
    !Array.isArray(value.columns) ||
    !Array.isArray(value.rows)
  ) {
    return null;
  }
  const keys = value.columns.map((column, index) =>
    isObject(column)
      ? text(column.key) || columnName(column, index)
      : columnName(column, index),
  );
  const rows = value.rows.map((row) =>
    Array.isArray(row)
      ? row
      : isObject(row)
        ? keys.map((key) => row[key])
        : [row],
  );
  const id = value.execution_id ?? value.id;
  return {
    id: id === undefined || id === null ? undefined : String(id),
    columns: value.columns.map(columnName),
    rows,
  };
};

const toTables = (value: unknown): AgentTable[] =>
  (Array.isArray(value) ? value : value ? [value] : [])
    .map(toTable)
    .filter((table): table is AgentTable => table !== null);

const toSql = (value: unknown): AgentSql | null => {
  if (typeof value === "string") return value.trim() ? { sql: value } : null;
  if (!isObject(value) || !text(value.sql).trim()) return null;
  const id = value.sql_id ?? value.id;
  return {
    id: id === undefined || id === null ? undefined : String(id),
    sql: text(value.sql),
  };
};

const toSqls = (value: unknown): AgentSql[] =>
  (Array.isArray(value) ? value : value ? [value] : [])
    .map(toSql)
    .filter((sql): sql is AgentSql => sql !== null);

const toProposal = (value: unknown) => {
  if (typeof value === "string") return value;
  if (!isObject(value)) return "";
  return (
    text(value.summary) ||
    text(value.title) ||
    text(value.description) ||
    text(value.message)
  );
};

const toProposals = (value: unknown): string[] =>
  (Array.isArray(value) ? value : value ? [value] : [])
    .map(toProposal)
    .filter(Boolean);

/** 답변의 표 · SQL · 제안 — done 이벤트와 저장된 답변(meta)이 같은 이름을 쓴다 */
const extrasOf = (source: Json) => {
  const tables = toTables(source.results ?? source.tables);
  const sql = toSqls(source.sql);
  const proposals = toProposals(source.proposals);
  return {
    ...(tables.length ? { tables } : {}),
    ...(sql.length ? { sql } : {}),
    ...(proposals.length ? { proposals } : {}),
  };
};

/* ---------- 메시지 ---------- */

const toMessage = (message: AgentServerMessage): ChatMessage => {
  const role = message.role === "user" ? "user" : "assistant";
  return {
    id: String(message.id),
    role,
    content: text(message.content),
    createdAt: text(message.created_at) || now(),
    ...(role === "assistant" && isObject(message.meta)
      ? extrasOf(message.meta)
      : {}),
  };
};

export const toMessages = (detail: AgentSessionDetail): ChatMessage[] =>
  (detail.messages ?? []).map(toMessage);

/* ---------- 스트림 이벤트 (명세 6) ---------- */

const PHASE_LABELS: Record<string, string> = {
  thinking: "생각하는 중",
};

const statusText = (data: Json) => {
  if (text(data.message)) return text(data.message);
  if (text(data.tool)) return `${text(data.tool)} 실행 중`;
  const phase = text(data.phase);
  return PHASE_LABELS[phase] ?? phase;
};

/** id 가 같으면 바꾸고 없으면 붙인다 */
const upsert = <T extends { id?: string }>(list: T[] | undefined, item: T) => {
  const current = list ?? [];
  const index =
    item.id === undefined ? -1 : current.findIndex((x) => x.id === item.id);
  return index < 0
    ? [...current, item]
    : current.map((x, i) => (i === index ? item : x));
};

const parseData = (data: string): Json => {
  try {
    const value: unknown = JSON.parse(data);
    return isObject(value) ? value : { value };
  } catch {
    return { text: data };
  }
};

const errorText = (data: Json) => {
  const detail = data.detail ?? data.message ?? data.error;
  if (typeof detail === "string" && detail) return detail;
  if (isObject(detail) && typeof detail.message === "string")
    return detail.message;
  return "답변을 받지 못했습니다.";
};

/** 받는 중인 답변에 이벤트 하나를 반영한다. 모르는 이벤트는 건너뛴다 */
export const applyEvent = (
  message: ChatMessage,
  event: SseEvent,
): ChatMessage => {
  const data = parseData(event.data);
  switch (event.event) {
    case "status":
      return { ...message, status: statusText(data) || message.status };
    case "token":
      return { ...message, content: message.content + text(data.text) };
    case "sql_preview": {
      const sql = toSql(data);
      return sql ? { ...message, sql: upsert(message.sql, sql) } : message;
    }
    case "rows": {
      const table = toTable(data);
      return table
        ? { ...message, tables: upsert(message.tables, table) }
        : message;
    }
    case "proposal": {
      const proposal = toProposal(data);
      return proposal
        ? { ...message, proposals: [...(message.proposals ?? []), proposal] }
        : message;
    }
    case "refusal": {
      const reason = text(data.reason) || text(data.message) || text(data.text);
      return reason && !message.content
        ? { ...message, content: reason }
        : message;
    }
    case "done": {
      // 받은 토큰 뒤에 붙이지 말고 done.answer 로 바꾼다 — 붙이면 답이 두 번 나온다
      const answer = text(data.answer);
      return {
        ...message,
        content: answer || message.content,
        ...extrasOf(data),
        streaming: false,
        status: undefined,
      };
    }
    case "error":
      return {
        ...message,
        error: errorText(data),
        streaming: false,
        status: undefined,
      };
    default:
      // gate · evidence 등 — 지금 화면에서는 보이지 않는다
      return message;
  }
};
