import { cellOf, dataRows } from "./support/grid";
import { expect, test } from "./support/test";

const SELECTED = /\bdx-selection\b/;

/**
 * #671 — 한 번 눌러 편집을 여는 그리드(startEditAction="click")에서 편집 칸을 눌러도
 * 그 행이 선택된다. 예전에는 커서만 들어가고 행은 선택되지 않았다
 * (공통: src/app/devextreme-defaults.ts 의 cellClick).
 */
test("계획생산 작업지시 — 편집 칸을 눌러도 그 행이 선택된다 (#671)", async ({ page, app }) => {
  const row = (n: number) => ({
    lot_div_no: `UF26110${n}-0001`,
    lot_div_seq: 1,
    prod_pln_dt: `2026-11-0${n}`,
    wrk_expt_dt: `2026-11-0${n}`,
    itm_cd: `E2E-00${n}`,
    itm_nm: `테스트 품목 ${n}`,
    itm_sz_nm: "규격",
    lot_div_qty: 10 * n,
    uom_nm: "EA",
    wrk_man_cd: "e2e",
    usr_n1st_nm: "테스트",
    mm_rmk: "",
  });
  app.mockApi("/man/prod/pln/list", { items: [row(1), row(2), row(3)], count: 3 });

  await page.goto("/production-management/planned-production");
  await app.settle();

  const grid = page.locator(".planned-production__grid");
  const rows = dataRows(grid);
  await expect(rows).toHaveCount(3);

  // 글자 편집 칸
  await (await cellOf(grid, rows.nth(1), "비고")).click();
  await expect(rows.nth(1)).toHaveClass(SELECTED);
  await expect(rows.nth(0)).not.toHaveClass(SELECTED);

  // 숫자 편집 칸
  await (await cellOf(grid, rows.nth(2), "작업수량*")).click();
  await expect(rows.nth(2)).toHaveClass(SELECTED);
  await expect(rows.nth(1)).not.toHaveClass(SELECTED);

  // 읽기 전용 칸은 원래도 선택됐다
  await (await cellOf(grid, rows.nth(0), "품명")).click();
  await expect(rows.nth(0)).toHaveClass(SELECTED);
  await expect(rows.nth(2)).not.toHaveClass(SELECTED);

  expect(app.writeCalls, "누르기만 했는데 저장이 나갔다").toEqual([]);
});

/**
 * #687 — 품목 가입고 발주 정보: 체크는 체크박스 칸에서만. 예전에는 체크박스를 한 번
 * 누른 뒤부터 아무 칸이나 누르면 그 행이 체크됐다 (showCheckBoxesMode "onClick")
 */
test("품목 가입고 발주 정보 — 체크박스 칸에서만 체크된다 (#687)", async ({ page, app }) => {
  app.mockList("/inaud/tmp/mast/list", [{ coNo: "PRS-E2E", coNm: "테스트 매입처" }]);
  const detail = (n: number) => ({
    rn: n,
    purDt: "2026-11-01",
    purOrdNm: `PO261101-000${n}-1`,
    purOrdNo: `PO261101-000${n}`,
    purOrdSeq: "1",
    itmCd: `E2E-00${n}`,
    itmNm: `테스트 원자재 ${n}`,
    itmSzNm: "규격",
    uomNm: "EA",
    inspFlg: "무검사",
    purQty: "100.00",
    purRmnQty: "100.00",
    purInQty: "0.00",
    coUtPrc: "1000.00",
    purAmt: "100000.00",
    purItmRmk: null,
  });
  app.mockList("/inaud/tmp/detail/list", [detail(1), detail(2), detail(3)]);

  await page.goto("/material-management/order-subscription");
  await app.settle();

  // 매입처는 들어오면 첫 줄이 골라진다 → 발주 정보가 뜬다
  const grid = page.locator(".order-subscription-info__grid");
  const rows = dataRows(grid);
  await expect(rows).toHaveCount(3);

  // 체크 전: 다른 칸을 눌러도 체크되지 않는다
  await (await cellOf(grid, rows.nth(0), "품명")).click();
  await expect(rows.nth(0)).not.toHaveClass(SELECTED);

  // 체크박스 → 체크
  await rows.nth(0).locator(".dx-select-checkbox").click();
  await expect(rows.nth(0)).toHaveClass(SELECTED);

  // 체크한 뒤에도: 다른 행의 읽기 전용 칸 · 편집 칸을 눌러도 그 행은 체크되지 않는다
  await (await cellOf(grid, rows.nth(1), "품명")).click();
  await expect(rows.nth(1)).not.toHaveClass(SELECTED);
  await (await cellOf(grid, rows.nth(2), "입고수량")).click();
  await expect(rows.nth(2)).not.toHaveClass(SELECTED);

  // 처음 체크한 행은 그대로
  await expect(rows.nth(0)).toHaveClass(SELECTED);
  expect(app.writeCalls, "누르기만 했는데 저장이 나갔다").toEqual([]);
});
