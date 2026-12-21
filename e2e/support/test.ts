import { test as base, expect, type Page, type Route } from "@playwright/test";

export { expect };

export type ApiRequest = {
  method: string;
  /** `/api` 를 뗀 경로 — 예: `/qlt/etc-insp/list` */
  path: string;
  query: URLSearchParams;
  body: unknown;
};

type ApiReply = unknown | ((request: ApiRequest) => unknown);
type ApiMock = { method: string; path: string | RegExp; reply: ApiReply };

/** 등록하지 않은 조회는 "0건" 으로 답한다 — 화면은 빈 목록 상태로 열린다 */
const EMPTY_LIST = { rtnCd: "OK", rtnMsg: "조회 완료", data: [] };
const WRITE_OK = { rtnCd: "OK", rtnMsg: "처리 완료" };
/** `{rtnCd, data}` 로 감싸지 않고 배열을 그대로 돌려주는 조회 (화면 코드가 배열로 받는다) */
const BARE_ARRAY_PATHS = [/^\/cd\/item$/, /^\/cd\/rout$/];

/**
 * DevExtreme 기본(영문) 문구. 화면에 보이면 한국어 기본값(src/app/devextreme-defaults.ts)이
 * 그 그리드에 안 걸린 것이다 (#658 데이터 없음, #676 Loading 깜박임)
 */
const ENGLISH_DX_TEXT = ["No data", "Loading...", "Drag a column header here"];
const DX_MESSAGE_SELECTOR = [
  ".dx-loadpanel-message",
  ".dx-datagrid-nodata",
  ".dx-treelist-nodata",
  ".dx-empty-message",
  ".dx-group-panel-message",
].join(",");

const isBareArray = (path: string) => BARE_ARRAY_PATHS.some((p) => p.test(path));

declare global {
  interface Window {
    __e2eEnglishSeen?: string[];
  }
}

export class MesApp {
  readonly apiCalls: ApiRequest[] = [];
  readonly pageErrors: string[] = [];
  readonly consoleErrors: string[] = [];
  readonly externalRequests: string[] = [];
  private readonly mocks: ApiMock[] = [];
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  /** 조회 응답을 정한다. 나중에 등록한 것이 먼저 맞는다 */
  mockApi(path: string | RegExp, reply: ApiReply, method = "GET") {
    this.mocks.push({ method: method.toUpperCase(), path, reply });
  }

  /** 행 목록 — 보통은 `{rtnCd, data: rows}` 로 감싸고, 배열로 받는 조회는 그대로 */
  mockList(path: string, rows: unknown[]) {
    this.mockApi(path, isBareArray(path) ? rows : { ...EMPTY_LIST, data: rows });
  }

  async install(origin: string) {
    const { page } = this;

    // 로그인한 상태로 시작한다 — ProtectedRoutes 는 토큰이 있는지만 본다.
    // 진짜 로그인을 하지 않으므로 공용 계정의 다른 세션이 끊기지 않는다
    await page.addInitScript(() => {
      localStorage.setItem("auth_remember", "1");
      localStorage.setItem("auth_accessToken", "e2e-access-token");
      localStorage.setItem("auth_refreshToken", "e2e-refresh-token");
      localStorage.setItem("auth_user", JSON.stringify({ usrId: "e2e", usrN1stNm: "테스트" }));
    });

    // 영문 기본 문구가 한 번이라도 보였는지 기록한다 — 잠깐 떴다 사라지는 것도 잡는다
    await page.addInitScript(
      ({ selector, texts }) => {
        const seen: string[] = [];
        window.__e2eEnglishSeen = seen;
        let scheduled = false;
        const check = () => {
          scheduled = false;
          document.querySelectorAll(selector).forEach((el) => {
            const text = (el.textContent ?? "").trim();
            if (!text || !texts.some((t) => text.includes(t))) return;
            if (!(el as HTMLElement).checkVisibility()) return;
            if (!seen.includes(text)) seen.push(text);
          });
        };
        new MutationObserver(() => {
          if (scheduled) return;
          scheduled = true;
          requestAnimationFrame(check);
        }).observe(document, { childList: true, subtree: true, characterData: true });
      },
      { selector: DX_MESSAGE_SELECTOR, texts: ENGLISH_DX_TEXT },
    );

    page.on("pageerror", (error) => this.pageErrors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") this.consoleErrors.push(message.text());
    });

    // 백엔드 · 에이전트 호출은 모두 여기서 끝난다
    await page.route(
      (url) => url.origin === origin && (url.pathname.startsWith("/api/") || url.pathname.startsWith("/proxy/")),
      (route) => this.reply(route),
    );
    // 바깥 주소는 내보내지 않는다
    await page.route(
      (url) => url.origin !== origin && url.protocol.startsWith("http"),
      (route) => {
        this.externalRequests.push(route.request().url());
        return route.abort();
      },
    );
  }

  private async reply(route: Route) {
    const request = route.request();
    const url = new URL(request.url());
    let body: unknown = request.postData();
    try {
      body = request.postDataJSON();
    } catch {
      // JSON 이 아니면 문자열 그대로
    }
    const call: ApiRequest = {
      method: request.method(),
      path: url.pathname.replace(/^\/api/, ""),
      query: url.searchParams,
      body,
    };
    this.apiCalls.push(call);

    const mock = [...this.mocks]
      .reverse()
      .find(
        (m) =>
          m.method === call.method &&
          (typeof m.path === "string" ? m.path === call.path : m.path.test(call.path)),
      );
    const reply = mock
      ? typeof mock.reply === "function"
        ? mock.reply(call)
        : mock.reply
      : call.method !== "GET"
        ? WRITE_OK
        : isBareArray(call.path)
          ? []
          : EMPTY_LIST;
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(reply) });
  }

  /** 화면 청크 · 조회가 끝나 화면이 멈출 때까지 */
  async settle() {
    await this.page.waitForLoadState("networkidle");
    await expect(this.page.locator(".app__layout-content > *").first()).toBeAttached();
  }

  /** 지금까지 화면에 보인 DevExtreme 영문 문구 */
  async englishSeen(): Promise<string[]> {
    return this.page.evaluate(() => window.__e2eEnglishSeen ?? []);
  }

  /** 조회(GET) 외의 호출 — 화면을 열기만 했는데 저장 · 삭제가 나가면 안 된다 */
  get writeCalls() {
    return this.apiCalls.filter((c) => c.method !== "GET").map((c) => `${c.method} ${c.path}`);
  }
}

export const test = base.extend<{ app: MesApp }>({
  // 두 번째 인자를 `use` 로 부르면 react-hooks 린트가 훅으로 오해한다
  app: async ({ page, baseURL }, provide) => {
    const app = new MesApp(page);
    await app.install(new URL(baseURL!).origin);
    await provide(app);
    // E2E_LOG_API=1 — 화면이 부른 API 를 출력한다 (가짜 응답 모양을 맞출 때)
    if (process.env.E2E_LOG_API) {
      console.log(app.apiCalls.map((c) => `${c.method} ${c.path}?${c.query}`).join("\n"));
    }
    expect(app.pageErrors, "처리되지 않은 오류 (pageerror)").toEqual([]);
    expect(app.externalRequests, "바깥 주소로 나간 요청").toEqual([]);
  },
});
