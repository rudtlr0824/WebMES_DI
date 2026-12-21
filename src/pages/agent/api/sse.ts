/** SSE 한 건 — `event:` 가 없으면 `message` */
export type SseEvent = {
  event: string;
  data: string;
};

/**
 * POST 스트림은 브라우저 EventSource 를 쓸 수 없어 fetch 로 받은 글을 직접 나눈다.
 * 네트워크 조각 경계와 SSE 이벤트 경계가 다르므로(명세 6) 빈 줄이 올 때까지 모아 둔다.
 */
export class SseParser {
  private buffer = "";

  /** 받은 글을 더하고, 다 받은 이벤트만 돌려준다 */
  push(text: string): SseEvent[] {
    this.buffer += text.replace(/\r\n?/g, "\n");
    const events: SseEvent[] = [];
    let end = this.buffer.indexOf("\n\n");
    while (end >= 0) {
      const event = parseBlock(this.buffer.slice(0, end));
      if (event) events.push(event);
      this.buffer = this.buffer.slice(end + 2);
      end = this.buffer.indexOf("\n\n");
    }
    return events;
  }

  /** 스트림이 빈 줄 없이 끝났을 때 남은 이벤트 */
  flush(): SseEvent[] {
    const event = parseBlock(this.buffer);
    this.buffer = "";
    return event ? [event] : [];
  }
}

const parseBlock = (block: string): SseEvent | null => {
  let event = "message";
  const data: string[] = [];
  for (const line of block.split("\n")) {
    // `:` 로 시작하면 주석(연결 유지용)
    if (!line || line.startsWith(":")) continue;
    const colon = line.indexOf(":");
    const field = colon < 0 ? line : line.slice(0, colon);
    const value = colon < 0 ? "" : line.slice(colon + 1).replace(/^ /, "");
    if (field === "event") event = value;
    else if (field === "data") data.push(value);
  }
  return data.length ? { event, data: data.join("\n") } : null;
};
