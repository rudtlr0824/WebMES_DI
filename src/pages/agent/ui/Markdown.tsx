import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const REMARK_PLUGINS = [remarkGfm];

/**
 * 답변 본문 — LLM 답변은 마크다운이라 표 · 목록 · 굵게를 그대로 그린다
 * (시안 7204:74106 은 표를 `| 순위 | … |` 글자로 그렸지만 실제 답변을 위해 표로 그린다).
 * HTML 태그는 그리지 않는다 (react-markdown 기본값).
 */
export const Markdown = ({ content }: { content: string }) => (
  <div className="agent-markdown">
    <ReactMarkdown remarkPlugins={REMARK_PLUGINS}>{content}</ReactMarkdown>
  </div>
);
