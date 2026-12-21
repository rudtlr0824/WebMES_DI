/**
 * 리스트 단위 인쇄.
 *
 * 유진선 2026-08-07: "상단 리본에 있는 인쇄버튼은 전체 화면 인쇄이며,
 * 리스트별로 있는 인쇄버튼은 해당 리스트에 대한 인쇄입니다."
 * 2차 테스트 2026-10-05: 한 화면에 표가 3~4개 있어도 각 표의 인쇄는 그 표만
 * 찍어야 한다 — 메뉴·사이드바·다른 표가 같이 나오면 안 된다.
 *
 * 브라우저의 `window.print()` 는 문서 전체만 인쇄할 수 있다. 처음에는 대상
 * 밖을 `visibility: hidden` 으로 감추고 대상만 `position: absolute` 로 올렸는데,
 * 대상이 `overflow: hidden` + `position: relative` 인 영역(분할 패널 등) 안에
 * 있으면 그 영역 기준으로 놓이고 잘렸다 — 종이 가운데쯤에서 오른쪽이 잘린 표가
 * 나왔다 (수주등록 물품 내역).
 *
 * 그래서 인쇄 직전에 대상의 복사본을 body 바로 아래에 붙이고, `@media print`
 * 에서 body 의 다른 자식은 모두 숨긴다 (스타일: `shared/assets/styles/print.scss`).
 * 복사본은 어떤 영역에도 갇히지 않으니 잘리지 않고, 숨긴 영역이 자리를
 * 차지하지 않아 빈 페이지도 생기지 않는다.
 */

/** body 에 붙는다 — 인쇄 범위가 한 리스트로 좁혀졌다는 표시 */
export const PRINT_SCOPE_CLASS = "print-scope";
/** 인쇄할 요소(원본)에 붙는다 */
export const PRINT_TARGET_CLASS = "print-target";
/** body 바로 아래에 붙는 복사본의 틀 */
export const PRINT_CLONE_CLASS = "print-clone";

/**
 * cloneNode 는 입력값을 attribute 로만 복사한다 — React 가 넣은 현재 값
 * (value / checked) 은 빠지므로 원본에서 옮겨 적는다.
 */
function copyFormValues(source: HTMLElement, clone: HTMLElement): void {
  const from = source.querySelectorAll<HTMLInputElement>(
    "input, textarea, select",
  );
  const to = clone.querySelectorAll<HTMLInputElement>(
    "input, textarea, select",
  );
  from.forEach((field, i) => {
    const copy = to[i];
    if (!copy) return;
    if (field.type === "checkbox" || field.type === "radio") {
      if (field.checked) copy.setAttribute("checked", "");
      else copy.removeAttribute("checked");
    } else if (field instanceof HTMLTextAreaElement) {
      copy.textContent = field.value;
    } else {
      copy.setAttribute("value", field.value);
    }
  });
}

/**
 * `el` 영역만 인쇄한다. `el` 이 없으면 화면 전체 인쇄로 넘어간다.
 */
export function printElement(el: HTMLElement | null | undefined): void {
  if (!el) {
    window.print();
    return;
  }

  const body = document.body;
  const clone = el.cloneNode(true) as HTMLElement;
  copyFormValues(el, clone);
  clone.classList.add(PRINT_TARGET_CLASS);

  const holder = document.createElement("div");
  holder.className = PRINT_CLONE_CLASS;
  // 화면에서는 보이지 않는 곳에 원본과 같은 폭으로 놓인다 — print-zoom 이
  // 인쇄 직전에 그리드 폭을 재므로 레이아웃은 있어야 한다
  holder.style.width = `${el.offsetWidth}px`;
  holder.appendChild(clone);

  let restored = false;
  const restore = () => {
    if (restored) return;
    restored = true;
    holder.remove();
    body.classList.remove(PRINT_SCOPE_CLASS);
    window.removeEventListener("afterprint", restore);
  };

  body.appendChild(holder);
  body.classList.add(PRINT_SCOPE_CLASS);
  // Chrome 은 print() 가 끝난 뒤 이어서 실행되지만, 미리보기를 별도 창으로
  // 띄우는 브라우저를 위해 afterprint 도 함께 건다
  window.addEventListener("afterprint", restore);

  try {
    window.print();
  } finally {
    restore();
  }
}
