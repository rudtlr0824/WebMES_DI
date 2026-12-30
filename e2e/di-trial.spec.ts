import { test, expect } from "@playwright/test";
import dayjs from "dayjs";
import { menuPages } from "./support/menu";

test.beforeEach(async ({ request, baseURL }) => {
  test.skip(baseURL !== "http://127.0.0.1:8895", "전용 시험 서버가 필요합니다.");
  const res = await request.get("/__di_preview");
  expect(await res.text()).toBe("di-in-memory");
});

test("설비 추가 후 조회·수정·삭제와 원본 전환", async ({ page }, info) => {
  const code = "PLAY-" + Date.now();
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await page.goto("/di/utilities");
  await expect(page.locator(".di-panel")).toContainText("공기압축기");
  await button("추가").click();
  const modal = page.locator(".di-entry");
  for (const [label, value] of [["코드", code], ["명칭", "시험 장비"], ["공장 / 위치", "1동"],
    ["용량 / 규격", "소형"], ["보유 대수", "2"]]) {
    await modal.getByLabel(label, {exact: true}).fill(value);
  }
  await page.screenshot({ path: info.outputPath("form.png") });
  await modal.getByRole("button", {name:"저장"}).click();
  const row = page.locator(".dx-data-row").filter({hasText:code});
  await row.getByText(code).first().click();
  await button("수정").click();
  await modal.getByLabel("명칭").fill("수정된 장비");
  await modal.getByRole("button", {name:"저장"}).click();
  await expect(page.locator(".di-panel")).toContainText("수정된 장비");
  await row.getByText(code).first().click();
  page.once("dialog", (dialog) => dialog.accept());
  await button("삭제").click();
  await expect(row).toHaveCount(0);
  await page.goto("/production-management/planned-production");
  await expect(page.locator(".di-panel")).toContainText("생산계획");
  await button("기존 화면").click();
  await expect(page.locator(".di-package")).toBeVisible();
  await button("대일전자 화면").click();
  await expect(page.locator(".di-panel")).toBeVisible();
});

test("구성도 전용 화면 전체가 시험 데이터를 표시한다", async ({ page }, info) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const paths = menuPages.filter((m) => m.path.startsWith("/di/"));
  expect(paths.length).toBe(37);
  for (const { path } of paths) {
    await page.goto(path);
    if (path === "/di/sales-order") {
      await expect(page.locator(".di-sales")).toContainText("수주 목록");
      continue;
    }
    const grid = page.locator(".di-panel");
    await expect(grid).toBeVisible();
    await expect(page.locator(".di-tabs")).toHaveCount(0);
    const from = page.getByLabel("시작일", {exact:true});
    const to = page.getByLabel("종료일", {exact:true});
    if (await from.count()) {
      await expect(from).toHaveValue(dayjs().subtract(2,"month").format("YYYY-MM-DD"));
      await expect(to).toHaveValue(dayjs().format("YYYY-MM-DD"));
      // 단가 등 시험 자료 중에는 6개월 전에 등록한 항목도 있다.
      if (await grid.getByText("조회된 자료가 없습니다.",{exact:true}).count()) {
        await from.fill("");
        await to.fill("");
        await page.getByRole("button",{name:"조회",exact:true}).click();
      }
    }
    await expect(grid.locator(".dx-data-row").first(), path).toBeVisible();
    if (["/di/uph", "/di/monitor", "/di/daily", "/di/q-capability"].includes(path)) {
      await page.screenshot({ path: info.outputPath(path.slice(4) + ".png") });
    }
    expect(errors).toEqual([]);
  }
});

test("독립 생산계획과 제품별 툴 선택, LOT 스캔, 출하검사", async ({page}) => {
  const lot = "PW-" + Date.now();
  const button = (name: string) => page.getByRole("button", {name, exact:true});
  const dialog = page.locator(".di-entry");
  const field = (label: string) => dialog.getByLabel(label, {exact:true});
  await page.goto("/production-management/planned-production");
  await button("추가").click();
  await expect(field("수주번호")).toHaveCount(0);
  await field("제품").click();
  await page.locator(".dx-list-item:visible").filter({hasText:"T-P01"}).first().click();
  await field("지시 수량 (장)").fill("100");
  await field("LOT 번호").fill(lot);
  await expect(field("툴 번호 / 레이어")).toHaveValue(/TOOL-01/);
  await dialog.getByRole("button", {name:"저장"}).click();
  await expect(page.locator(".di-panel")).toContainText("WO-"+lot);
  await page.goto("/quality-control/shipping-inspection");
  await button("추가").click();
  const scan = dialog.getByPlaceholder("LOT 번호를 스캔하거나 입력 후 Enter");
  await scan.fill(lot);
  await scan.press("Enter");
  await expect(field("LOT / 수주")).not.toHaveValue("");
  await field("검사 수량").fill("100");
  await dialog.getByRole("button", {name:"저장"}).click();
  await expect(dialog.getByRole("alert")).toContainText("생산 완료");
  page.once("dialog",d=>d.accept());
  await button("취소").click();
  await page.goto("/production-management/performance-registration");
  await button("추가").click();
  await scan.fill(lot);
  await scan.press("Enter");
  await field("설비").click();
  await page.locator(".dx-list-item:visible").filter({hasText:"T-C02"}).first().click();
  await field("시작 시각").fill("16:00");
  await field("종료 시각").fill("17:00");
  await dialog.getByRole("button",{name:"저장"}).click();
  await expect(dialog).toHaveCount(0);
  await page.goto("/quality-control/shipping-inspection");
  await button("추가").click();
  await scan.fill(lot);
  await scan.press("Enter");
  await dialog.getByRole("button",{name:"저장"}).click();
  await expect(page.locator(".di-panel")).toContainText(lot);
  await page.goto("/di/wip");
  await expect(page.locator(".di-panel")).toContainText("TEST-104");
  await expect(page.locator(".di-panel")).not.toContainText(lot);
});

test("조회 사용자는 등록할 수 없고 승인자는 다른 사용자의 청구를 승인한다", async ({page}) => {
  await page.goto("/di/sub-order");
  const button = (name: string) => page.getByRole("button", {name, exact:true});
  await page.getByLabel("시험 사용자").selectOption("VIEW");
  await expect(page.getByText("시험 VIEW", {exact:true})).toBeVisible();
  await expect(page.locator(".di-panel")).toBeVisible();
  await expect(button("추가")).toHaveCount(0);
  await page.getByLabel("시험 사용자").selectOption("LEAD");
  await expect(page.getByText("시험 LEAD", {exact:true})).toBeVisible();
  await page.goto("/material-management/other-bills");
  await page.locator(".dx-data-row").getByText("REQ-02", {exact:true}).first().click();
  page.once("dialog", (dialog) => dialog.accept());
  await button("승인").click();
  await expect(page.locator(".di-panel")).not.toContainText("대기");
  await page.goto("/di/sub-order");
  await button("추가").click();
  await page.locator(".di-entry").getByLabel("승인 청구").click();
  await expect(page.locator(".dx-list-item:visible").filter({hasText:"REQ-02"}).first()).toBeVisible();
});

test("일괄 등록 양식과 시험 로그", async ({page}) => {
  await page.goto("/di/signals");
  await page.getByRole("button", {name:"일괄 등록"}).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("link")).toHaveAttribute("download", "설비 로그.csv");
  await dialog.getByLabel("CSV 파일").setInputFiles({
    name:"signal.csv", mimeType:"text/csv",
    buffer:Buffer.from("설비,발생일,발생 시각,이벤트,오류코드,LOT,온도 (℃),진동 (mm/s),도어,비고\nT-C02,2026-12-02,11:45,오류,E001,,,,미수집,시운전")
  });
  await dialog.getByRole("button", {name:"등록", exact:true}).click();
  await expect(dialog.getByRole("status")).toContainText("1건");
  await dialog.getByRole("button", {name:"닫기"}).click();
  await expect(page.locator(".di-panel")).toContainText("E001");
});


test("기존 수주등록은 수주 목록과 상세를 직접 열고 작업지시와 분리한다", async ({page}) => {
  await page.goto("/production-management/custom-production");
  const tabs = page.locator(".di-tabs");
  await expect(page.locator(".di-panel")).toContainText("작업지시등록(주문)");
  await expect(tabs).toHaveCount(0);
  const rail = page.getByRole("navigation",{name:"메뉴"});
  await rail.getByRole("button",{name:"영업/경영",exact:true}).click();
  await page.locator(".flyout").getByRole("button",{name:"수주등록",exact:true}).click();
  await expect(page).toHaveURL(/\/sales-management\/order-registration$/);
  const original = page.locator(".order-registration-page");
  await expect(original).toBeVisible();
  await expect(original).toContainText("수주 목록");
  await expect(original).toContainText("상세정보");
  await expect(page.locator(".di-root:visible")).toHaveCount(0);
});

test("품목과 거래처는 원본으로 열고 자재 설정은 한 곳에서 관리한다", async ({page}) => {
  await page.goto("/home");
  const rail = page.getByRole("navigation", {name:"메뉴"});
  const menu = page.locator(".flyout");
  const click = async (name:string) => menu.getByRole("button",{name,exact:true}).click();
  await rail.getByRole("button",{name:"기준정보",exact:true}).click();
  await click("품목마스터관리");
  await expect(page.getByRole("heading", {name:"품목 목록"})).toBeVisible();
  // 로컬 시험 DB에는 원본 원장이 없으므로 추가로 빈 상세 폼을 연다.
  await page.getByRole("button", {name:"추가",exact:true}).click();
  await expect(page.getByText("상세정보", {exact:true})).toBeVisible();
  await expect(page.getByText("품질검사대상", {exact:true})).toBeVisible();
  await expect(page.locator(".di-root")).toHaveCount(0);
  await expect(menu.getByText("품목 간편등록")).toHaveCount(0);
  await click("거래처관리");
  await expect(page.getByRole("heading",{name:"거래처 목록"})).toBeVisible();
  await page.getByRole("button",{name:"추가",exact:true}).click();
  await expect(page.getByText("사업자등록번호",{exact:true})).toBeVisible();
  await expect(page.locator(".di-root")).toHaveCount(0);
  await rail.getByRole("button",{name:"자재",exact:true}).click();
  await click("원판·부자재·스페어");
  await expect(page.locator(".di-panel")).toContainText("원판·부자재·스페어");
  await expect(page.locator(".di-tabs")).toHaveCount(0);
});

test("이전 링크는 원본 마스터와 통합 조회로 연결한다",async({page})=>{
  for(const [old,title] of [["parts","품목 목록"],["partners","거래처 목록"],["moves","자재수불장"],["supplied","자재수불장"]]){
    await page.goto("/di/"+old);
    await expect(page.getByRole("heading",{name:title,exact:true})).toBeVisible();
  }
  for(const [old,title] of [["settlement","월별 사급 정산"],["shipped","출하 내역"]]){
    await page.goto("/di/"+old);
    const report=page.locator("details.di-linked-report");
    await report.locator("summary").click();
    await expect(report).toContainText(title);
    await expect(report.locator(".dx-data-row").first()).toBeVisible();
  }
});
