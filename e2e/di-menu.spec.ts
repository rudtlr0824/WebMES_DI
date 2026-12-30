import { menuPages } from "./support/menu";
import { expect, test } from "./support/test";

const groups = [
  ["기준정보", "기준정보관리", 8],
  ["영업/경영", "영업/경영관리", 12],
  ["자재", "자재관리", 11],
  ["생산", "생산관리", 6],
  ["구매", "구매관리", 6],
  ["설비", "설비관리", 8],
  ["품질", "품질관리", 10],
  ["성과지표", "성과지표", 2],
] as const;

test("기준정보와 필수 업무를 별도 관련 업무 영역 없이 연결한다", async ({ page, app }) => {
  await page.goto("/home");
  await app.settle();
  const rail = page.getByRole("navigation", { name: "메뉴" });
  await expect(rail.locator(".sidebar__rail-label")).toHaveText([
    "검색", "에이전트", "메인홈", "즐겨찾기", ...groups.map(([label]) => label),
  ]);
  const available: string[] = [];
  for (const [label, title, count] of groups) {
    await rail.getByRole("button", { name: label, exact: true }).click();
    const panel = page.locator(".flyout");
    await expect(panel.locator(".flyout__title")).toHaveText(title);
    const rows = panel.locator(".flyout__body");
    const size = await rows.evaluate((el) => {
      const children = Array.from(el.children);
      const split = children.findIndex((c) => c.classList.contains("flyout__extras"));
      return split === -1 ? children.length : split;
    });
    expect(size).toBe(count);
    await expect(panel.getByText("관련 업무",{exact:true})).toHaveCount(0);
    expect(await rows.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await expect(rows.locator("button:disabled")).toHaveCount(0);
    await expect(rows.locator(".flyout__pending")).toHaveCount(0);
    await expect(rows.locator("[aria-expanded=false]")).toHaveCount(0);
    available.push(...await rows.locator("button:enabled:not([aria-expanded])").allTextContents());
  }
  expect(available.sort()).toEqual(menuPages.filter((m) => !["/home", "/agent"].includes(m.path)).map((m) => m.name).sort());
  expect(available.length).toBe(104);
  expect(app.writeCalls).toEqual([]);
});

test("기존 이름으로 검색하고 주문과 생산계획 및 입출고를 구분한다", async ({ page, app }) => {
  await page.goto("/home");
  await app.settle();
  const menu = page.locator(".sidebar");
  await menu.getByRole("button", { name: "검색", exact: true }).click();
  const search = menu.getByLabel("메뉴 검색");
  for (const [oldName, name] of [
    ["로그인현황", "사용자로그인현황"], ["시스템분류코드", "공통자료관리"], ["사용자관리", "사용자권한관리"],
    ["제품 마스터관리", "제품등록관리"], ["수금관리", "매출관리"],
    ["수금현황", "고객사 미수금현황"],
  ]) {
    await search.fill(oldName);
    await expect(menu.getByRole("button", { name, exact: true })).toBeEnabled();
  }
  await search.fill("홀단가");
  await expect(menu.getByRole("button", { name: /홀 단가등록/ })).toBeEnabled();

  await search.fill("작업지시등록");
  await expect(menu.locator(".flyout__search-row")).toHaveCount(1);
  await search.press("ArrowDown");
  await search.press("Enter");
  await expect(page).toHaveURL(/\/production-management\/custom-production$/);
  await menu.getByRole("button", { name: "영업/경영", exact: true }).click();
  await expect(menu.getByRole("button", { name: "작업지시등록(주문)", exact: true })).toBeVisible();
  await expect(menu.getByText("생산계획")).toHaveCount(0);
  await menu.getByRole("button", { name: "생산", exact: true }).click();
  await menu.getByRole("button", { name: "생산계획", exact: true }).click();
  await expect(page).toHaveURL(/\/production-management\/planned-production$/);
  await menu.getByRole("button", { name: "자재", exact: true }).click();
  const group = (label: string) => menu.locator(".flyout__group").filter({
    has: page.getByRole("button", {name: label, exact: true}),
  }).locator(".flyout__row--nested");
  await expect(group("품목입고")).toHaveText(["품목 정입고", "품목 기타입고", "입고현황"]);
  await expect(group("품목출고")).toHaveText(["생산불출", "판매출고", "품목 기타출고", "출고현황"]);
  expect(app.writeCalls).toEqual([]);
});

test("옛 탭과 즐겨찾기는 같은 ID의 현재 메뉴로 복원한다", async ({ page, app }) => {
  await page.addInitScript(() => {
    const old = { id: "3-2", categoryId: "3", name: "제품마스터관리", path: "/basic-code-management/product-master" };
    const removed = { id: "retired", name: "자재수불장", path: "/material-management/ledger" };
    localStorage.setItem("favorite-tabs", JSON.stringify([old, removed]));
    sessionStorage.setItem("stored-tabs", JSON.stringify([old]));
    sessionStorage.setItem("active-tab", JSON.stringify(old));
  });
  await page.goto("/home");
  await app.settle();
  await expect(page).toHaveURL(/\/basic-code-management\/product-master$/);
  await expect(page.locator(".navbar__item-title")).toHaveText("제품등록관리");
  const rail = page.getByRole("navigation", { name: "메뉴" });
  await expect(rail.getByRole("button", { name: "영업/경영" })).toHaveAttribute("aria-current", "true");
  await rail.getByRole("button", { name: "즐겨찾기" }).click();
  await expect(page.locator(".flyout__row")).toHaveText("제품등록관리");
  expect(app.writeCalls).toEqual([]);
});
