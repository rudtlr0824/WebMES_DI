/** 알림 팝업(ConfirmPopup) 바깥 래퍼 — `ui/popup/Popup.tsx` */
const ALERT_POPUP_SELECTOR = ".custom-popup-wrapper .dx-overlay-content";

const POLL_MS = 100;
/** 팝업을 이보다 오래 열어 두면 커서 옮기기를 그만둔다 */
const GIVE_UP_MS = 120_000;

function isAlertOpen() {
  return Array.from(
    document.querySelectorAll<HTMLElement>(ALERT_POPUP_SELECTOR),
  ).some((el) => el.offsetParent !== null);
}

/**
 * 알림 팝업이 닫힌 뒤에 `focus` 를 부른다 (열려 있지 않으면 다음 틱에 바로).
 *
 * 10-07 재테스트 Q4 (하산): 저장할 때 필수 칸이 비면 "[설비코드]을
 * 입력해주세요." 팝업이 뜨고, 확인을 누르면 커서가 어디에도 없었다 —
 * 팝업이 뜨면서 칸의 포커스를 가져가고 닫힐 때 돌려주지 않는다. 그래서
 * 팝업이 닫힌 뒤에 비어 있던 칸으로 커서를 옮긴다.
 */
export function focusWhenFree(focus: () => void) {
  const start = Date.now();
  const tick = () => {
    if (isAlertOpen()) {
      if (Date.now() - start < GIVE_UP_MS) window.setTimeout(tick, POLL_MS);
      return;
    }
    focus();
  };
  // 팝업은 같은 틱의 상태 변경으로 그려진다 — 그려진 뒤에 본다
  window.setTimeout(tick, POLL_MS);
}

/** 본문 편집기(HtmlEditor)의 글 쓰는 곳 — 공지사항·개발요청 내용 */
const EDITABLE_SELECTOR = '[contenteditable="true"]';

/** 커서를 둘 수 있는 입력 칸 */
const FIELD_SELECTOR = [
  "input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]):not(:disabled)",
  "textarea:not(:disabled)",
  EDITABLE_SELECTOR,
].join(", ");

/**
 * 저장 때 빈 필수 칸에 붙는 표시 — `grid-cell-states.scss` 의 빨간 칸, 또는
 * Formik 검증에 걸린 공용 `Input` (`error-input`, 사용자관리)
 */
const REQUIRED_ERROR_SELECTOR = ".field-state--required-error, .error-input";

type FieldTarget = { invalid?: boolean; selector?: string };

function pickField(
  root: HTMLElement,
  { invalid, selector }: FieldTarget,
): HTMLElement | null {
  if (selector) {
    // 짚어 준 칸은 읽기 전용 콤보여도 그 칸에 둔다 (키보드로 열 수 있다)
    const box = root.querySelector<HTMLElement>(selector);
    if (!box) return null;
    if (box.matches(FIELD_SELECTOR)) return box;
    // 본문 편집기는 위에 글꼴 콤보(툴바)가 있다 — 본문을 먼저 고른다
    return (
      box.querySelector<HTMLElement>(EDITABLE_SELECTOR) ??
      box.querySelector<HTMLElement>(FIELD_SELECTOR)
    );
  }
  if (invalid) {
    const marked = root.querySelector<HTMLElement>(REQUIRED_ERROR_SELECTOR);
    if (!marked) return null;
    return marked.matches(FIELD_SELECTOR)
      ? marked
      : marked.querySelector<HTMLElement>(FIELD_SELECTOR);
  }
  // 읽기 전용(표시만 하는 칸, 검색 없는 콤보)은 건너뛰고 타자를 칠 수 있는
  // 첫 칸을 고른다
  return (
    Array.from(root.querySelectorAll<HTMLElement>(FIELD_SELECTOR)).find(
      (el) =>
        el.offsetParent !== null &&
        !(el as HTMLInputElement).readOnly &&
        !el.closest(".dx-state-disabled, .dx-state-readonly"),
    ) ?? null
  );
}

/** 폼이 그려질 때까지 기다리는 횟수 × 간격 */
const FIELD_TRIES = 20;
const FIELD_RETRY_MS = 50;

/**
 * 폼(상세 정보) 화면에서 커서를 옮긴다 — 그리드가 아닌 화면용.
 *
 * - 기본: `추가` 로 연 빈 폼의 첫 입력 칸.
 * - `invalid: true`: 저장할 때 빨갛게 표시된 첫 필수 칸.
 * - `selector`: 그 칸 — 빨간 표시가 없는 폼에서 저장을 막은 칸을 짚는다.
 *
 * 알림 팝업이 떠 있으면 닫힌 뒤에 옮긴다.
 *
 * 폼은 상태가 바뀐 뒤에 그려지므로 칸이 보일 때까지 잠깐 다시 본다.
 */
export function focusFormField(
  getRoot: () => HTMLElement | null | undefined,
  options?: FieldTarget,
) {
  focusWhenFree(() => {
    let tries = 0;
    const tick = () => {
      const root = getRoot();
      const field = root ? pickField(root, options ?? {}) : null;
      if (field) {
        field.focus();
        return;
      }
      tries += 1;
      if (tries < FIELD_TRIES) window.setTimeout(tick, FIELD_RETRY_MS);
    };
    tick();
  });
}
