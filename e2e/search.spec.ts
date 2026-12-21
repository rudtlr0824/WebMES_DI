import type { QltEtcInspListItem } from "../src/entities/qlt-etc-insp/model/types";
import type { QltSlOutInspListItem } from "../src/entities/qlt-out-insp/model/types";
import type { Notice } from "../src/entities/notice/model/types";
import { dataRows, ribbonSearch } from "./support/grid";
import { expect, test, type MesApp } from "./support/test";

/**
 * 조회단 검색 규칙 (2026-11-05 요청 · FilterGroup):
 * - 글자를 치는 동안에는 목록을 거르지 않는다
 * - Enter · `검색` 버튼을 누르면 거른다
 * - 지우면(X 버튼 · 글자를 다 지움) 그 자리에서 전체 목록으로 돌아온다
 */
type SearchCase = {
  name: string;
  path: string;
  /** 목록 그리드를 담은 요소 — 화면에 그리드가 여럿이면 목록 쪽으로 좁힌다 */
  grid: string;
  mock: (app: MesApp) => void;
  total: number;
  /** 한 행만 남기는 검색어와 그 행에 보여야 할 글자 */
  term: string;
  match: string;
};

const etcInsp = (over: Partial<QltEtcInspListItem>): QltEtcInspListItem => ({
  lotDivNo: "",
  lotDivSeq: "1",
  itmCd: null,
  itmNm: null,
  itmSzNm: null,
  n1stItmGrpNm: null,
  inspDt: null,
  mtrlMakeDt: null,
  uomNm: "EA",
  lotDivQty: "10.00",
  prodGdQty: "10.00",
  gdQty: "10.00",
  badQty: "0.00",
  prssInspFlg: null,
  inspFlg: "Y",
  gbn: "적합",
  lotNo: null,
  inspDesc: null,
  szCd: null,
  szCd2: null,
  szCd3: null,
  szCd4: null,
  szCd5: null,
  szVal: null,
  szVal2: null,
  szVal3: null,
  szVal4: null,
  szVal5: null,
  ...over,
});

const slOutInsp = (over: Partial<QltSlOutInspListItem>): QltSlOutInspListItem => ({
  slRlseDt: "2026-11-01",
  slRlseNo: "",
  slRlseSeq: 1,
  rlseCmdNo: null,
  slCoCd: null,
  coNm: null,
  slItmCd: null,
  itmNm: null,
  itmSzNm: null,
  uomCd: "EA",
  uomNm: "EA",
  slItmQty: "100.00",
  badQty: null,
  inspNo: null,
  mtrlMakeDt: null,
  mtrlExpDy: null,
  lotNo: null,
  inspDt: null,
  inspFlg: "Y",
  gbn: "합격",
  okFlg: null,
  slItmRmk: null,
  ...over,
});

const cases: SearchCase[] = [
  {
    name: "계획생산 작업검사 현황",
    path: "/quality-control/other-work-inspection-status",
    grid: "main.other-work-inspection-status",
    mock: (app) =>
      app.mockList("/qlt/etc-insp/list", [
        etcInsp({ lotDivNo: "UF261101-0001", itmCd: "E2E-A01", itmNm: "알파 밸브" }),
        etcInsp({ lotDivNo: "UF261102-0001", itmCd: "E2E-B02", itmNm: "베타 플랜지" }),
        etcInsp({ lotDivNo: "UF261103-0001", itmCd: "E2E-C03", itmNm: "감마 볼트" }),
      ]),
    total: 3,
    term: "베타",
    match: "UF261102-0001",
  },
  {
    name: "출하검사 현황",
    path: "/quality-control/shipping-inspection-status",
    grid: ".app__layout-content",
    mock: (app) =>
      app.mockList("/qlt/sl-out-insp/list", [
        slOutInsp({ slRlseNo: "S261101-0001", coNm: "가나상사", slItmCd: "E2E-A01", itmNm: "알파 밸브" }),
        slOutInsp({ slRlseNo: "S261102-0001", coNm: "다라산업", slItmCd: "E2E-B02", itmNm: "베타 플랜지" }),
        slOutInsp({ slRlseNo: "S261103-0001", coNm: "마바물산", slItmCd: "E2E-C03", itmNm: "감마 볼트" }),
      ]),
    total: 3,
    term: "다라산업",
    match: "S261102-0001",
  },
  {
    name: "공지사항",
    path: "/system-management/announcement",
    grid: ".notice__table-wrapper",
    mock: (app) => {
      const notices: Notice[] = [
        { rn: 1, ntcNo: 3, titDesc: "설비 점검 안내", creDt: "2026-11-03" },
        { rn: 2, ntcNo: 2, titDesc: "연말 재고 실사", creDt: "2026-11-02" },
        { rn: 3, ntcNo: 1, titDesc: "시스템 업데이트", creDt: "2026-11-01" },
      ];
      app.mockList("/sys/notice", notices);
      // 들어오면 첫 글을 골라 내용을 연다 (검수3 #69)
      app.mockApi(/^\/sys\/notice\/\d+$/, {
        rtnCd: "OK",
        rtnMsg: "조회 완료",
        data: { creUsrNm: "테스트", creDt: "2026-11-03", updDt: "2026-11-03", subjDesc: "본문", fileNm: null, downloadUrl: null },
      });
    },
    total: 3,
    term: "재고",
    match: "연말 재고 실사",
  },
];

for (const c of cases) {
  test(`${c.name} — 검색은 Enter · 버튼으로 거르고, 지우면 전체로 돌아온다`, async ({ page, app }) => {
    c.mock(app);
    await page.goto(c.path);
    await app.settle();

    const rows = dataRows(page.locator(c.grid));
    const search = ribbonSearch(page.locator(".app__layout-content"));
    await expect(rows).toHaveCount(c.total);

    // 치는 동안에는 그대로 — "바뀌지 않는다" 는 바로 확인하면 다시 그려지기 전에 통과해 버린다.
    // 잠깐 기다린 뒤에 센다 (일부러 거르게 고쳐 보니 기다리지 않으면 못 잡았다)
    await search.input.fill(c.term);
    await page.waitForTimeout(500);
    await expect(rows).toHaveCount(c.total);

    // Enter → 한 행
    await search.input.press("Enter");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText(c.match);

    // X → 전체
    await search.clear.click();
    await expect(search.input).toHaveValue("");
    await expect(rows).toHaveCount(c.total);

    // 버튼 → 한 행, 글자를 다 지우면 → 전체
    await search.input.fill(c.term);
    await search.button.click();
    await expect(rows).toHaveCount(1);
    await search.input.fill("");
    await expect(rows).toHaveCount(c.total);
  });
}
