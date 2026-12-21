# E2E 테스트 (Playwright) — 파일럿

```bash
npm run test:e2e          # 전부 (약 2분)
npm run test:e2e:ui       # 화면을 보면서 하나씩
npx playwright show-report
```

- 설치된 Chrome 을 쓴다 (`channel: "chrome"`) — 브라우저를 따로 내려받지 않는다.
- 개발 서버는 테스트가 8895 포트에 따로 띄운다. 평소 쓰는 8880 은 건드리지 않는다.

## 백엔드에 닿지 않는다

- 모든 `/api/*` · `/proxy/*` 요청은 브라우저에서 가짜 응답으로 끝난다 (`support/test.ts`).
  등록하지 않은 조회는 0건, 저장 · 삭제는 `OK` 로 답한다. 바깥 주소로 나가는 요청은 막고 실패로 본다.
- 로그인도 하지 않는다 — 가짜 토큰을 넣고 시작한다. 공용 계정의 다른 세션이 끊기지 않고,
  공용 DB 에 쓰지 않으며, 지울 테스트 데이터도 없다.
- 그래서 **백엔드가 바뀐 것(필드 이름 · 응답 모양 · 빈 데이터)은 잡지 못한다.**

## 무엇을 보나

| 파일 | 내용 |
|---|---|
| `smoke.spec.ts` | 왼쪽 메뉴(`sidebar.data.tsx`)의 모든 화면을 연다 — 오류 화면, 처리되지 않은 오류, `console.error`, DevExtreme 영문 문구(`No data` · `Loading...`), 열기만 했는데 나간 저장 요청 |
| `search.spec.ts` | 조회단 검색 — 치는 동안은 그대로, Enter · `검색` 으로 거르고, 지우면 전체로 (2026-11-05 규칙) |
| `selection.spec.ts` | #671 편집 칸을 눌러도 행 선택 · #687 체크는 체크박스 칸에서만 |

## 테스트를 더할 때

- 회귀 버그를 고치면 그 규칙을 테스트로 남긴다 — 같은 버그가 다시 나오지 않게.
- 목록 데이터는 `app.mockList(경로, 행들)` 로 준다. `{rtnCd, data}` 로 감싸지 않고 배열을
  그대로 받는 조회(`/cd/item` 등)는 `support/test.ts` 의 `BARE_ARRAY_PATHS` 에 적는다.
- 화면이 어떤 API 를 부르는지 보려면: `E2E_LOG_API=1 npm run test:e2e -- -g "화면 이름"`.
- 1px 디자인 차이, Windows 배율에서만 나는 문제는 잡지 못한다 — 손으로 확인한다.
