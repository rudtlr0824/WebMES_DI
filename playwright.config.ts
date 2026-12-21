import { defineConfig } from "@playwright/test";

// e2e 전용 개발 서버 포트 — 평소 쓰는 8880 과 겹치지 않게 따로 띄운다
const PORT = 8895;

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    // 따로 브라우저를 내려받지 않고 설치된 Chrome 을 쓴다
    channel: "chrome",
    viewport: { width: 1600, height: 900 },
    locale: "ko-KR",
    timezoneId: "Asia/Seoul",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: `npx vite --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 120_000,
    // 백엔드 프록시를 끈다 — 테스트의 API 는 전부 브라우저에서 가짜 응답으로 막는다.
    // 혹시 막지 못한 요청이 있어도 실제 서버(공용 DB)에는 닿지 않는다
    env: { VITE_API_URL: "", AGENT_API_URL: "", AGENT_API_KEY: "" },
  },
});
