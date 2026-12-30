import { useEffect, useRef } from "react";

/** 취소 버튼과 Esc가 같은 변경 확인을 거친다. 열린 선택 목록은 먼저 닫는다. */
export function useCancelEntry(active:boolean, dirty:boolean, busy:boolean, close:()=>void) {
  const ref = useRef<HTMLFormElement>(null);
  const cancel = () => {
    if (active && !busy && (!dirty || window.confirm("저장하지 않은 입력 내용이 있습니다. 취소하시겠습니까?"))) close();
  };
  useEffect(() => {
    if (!active) return;
    function escape(e:KeyboardEvent) {
      if (e.key !== "Escape" || e.repeat || e.isComposing || e.defaultPrevented || !ref.current?.getClientRects().length) return;
      if (document.querySelector('dialog[open], .dx-dropdowneditor-active, .dx-overlay-wrapper:not(.dx-state-invisible) [role="dialog"]')) return;
      e.preventDefault();
      e.stopPropagation();
      cancel();
    }
    window.addEventListener("keydown", escape, true);
    return () => window.removeEventListener("keydown", escape, true);
  });
  return {ref,cancel};
}
