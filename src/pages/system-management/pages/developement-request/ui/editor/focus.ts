import { focusFormField } from "@/shared/lib";

/**
 * 작성 폼의 칸에 커서를 둔다 (10-07 Q4) — 기본은 제목, `content` 면 본문.
 * 상세 쪽 `추가` 에서도 부르므로 폼을 클래스로 찾는다.
 */
export const focusRequestEditor = (part?: "content") =>
  focusFormField(
    () => document.querySelector<HTMLElement>(".development-details--create .board-form"),
    part ? { selector: ".rich-text-editor" } : undefined,
  );
