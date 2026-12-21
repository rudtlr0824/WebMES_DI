export type ChatRole = "user" | "assistant";

/** 답변에 딸린 조회 결과 표 — `rows` 이벤트 · done.results · meta (명세 7) */
export type AgentTable = {
  /** execution_id — 같은 실행의 결과가 다시 오면 바꾼다 */
  id?: string;
  columns: string[];
  /** 칸 값은 받은 그대로 (숫자는 숫자) — 그릴 때 · 엑셀로 낼 때 모양을 정한다 */
  rows: unknown[][];
};

/** 답변이 실행한 SQL — `sql_preview` 이벤트 · done.sql */
export type AgentSql = {
  /** sql_id — 같은 SQL 이 다시 오면 바꾼다 */
  id?: string;
  sql: string;
};

export type ChatMessage = {
  id: string;
  role: ChatRole;
  /** 사용자 질문은 그대로, 답변은 마크다운 */
  content: string;
  /** ISO 문자열 */
  createdAt: string;
  tables?: AgentTable[];
  sql?: AgentSql[];
  /** 제안 — 지금 키로는 확정할 수 없어 글로만 보인다 (명세 6) */
  proposals?: string[];
  /** 답을 받는 중 — 점 세 개 + 처리 상태 */
  streaming?: boolean;
  /** 처리 상태 (`status` 이벤트) */
  status?: string;
  /** 답변을 받지 못한 이유 */
  error?: string;
};

export type Conversation = {
  /** 서버가 준 대화 id (as_ + 16진수 10자리). 첫 질문을 보내는 동안은 임시 id */
  id: string;
  /** 최근 기록에 보일 이름 — 첫 질문 */
  title: string;
  /** ISO 문자열 — 대화 맨 위 `목요일 08:43` */
  createdAt: string;
  messages: ChatMessage[];
  /** 메시지를 서버에서 받아 왔는지 — 목록에는 대화 정보만 온다 */
  loaded: boolean;
  /** 메시지를 받아 오는 중 */
  loading?: boolean;
};
