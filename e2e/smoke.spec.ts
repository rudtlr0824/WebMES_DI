import { menuPages } from "./support/menu";
import { expect, test } from "./support/test";

/**
 * 메뉴의 모든 화면이 열리는지 — 조회는 모두 0건으로 답한다.
 * 공통 파일(overrides.scss, devextreme-defaults.ts, 공통 컴포넌트)을 고쳤을 때
 * 다른 화면이 깨지는 것을 잡는다.
 */
test.describe("모든 화면 열기", () => {
  test("메뉴 목록을 읽었다", () => {
    expect(menuPages.length).toBeGreaterThan(50);
  });

  for (const menu of menuPages) {
    test(`${menu.name} — ${menu.path}`, async ({ page, app }) => {
      await page.goto(menu.path);
      await app.settle();

      await expect(page.getByText("페이지를 표시할 수 없습니다.")).toHaveCount(0);
      expect(await app.englishSeen(), "DevExtreme 영문 기본 문구").toEqual([]);
      expect(app.writeCalls, "화면을 열 때 나간 저장 · 삭제 요청").toEqual([]);
      expect(app.consoleErrors, "console.error").toEqual([]);
    });
  }
});
