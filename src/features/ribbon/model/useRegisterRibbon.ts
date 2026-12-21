import { useEffect, useRef } from "react";
import { useRibbon } from "./useRibbon";
import type { RibbonButton } from "./types";

/**
 * 인쇄는 어느 화면이든 리본 맨 오른쪽에 둔다 (2026-10-16 요청: "모든 화면에서 인쇄는
 * 맨 끝"). 화면마다 배열 순서가 달라 29개 화면이 `… 인쇄 · 저장` 이었다 — 화면을
 * 하나씩 고치지 않고 등록할 때 한 번에 뒤로 보낸다. 나머지 순서는 화면이 정한 그대로다.
 */
const printLast = (buttons: RibbonButton[]) => [
  ...buttons.filter((b) => b.key !== "print"),
  ...buttons.filter((b) => b.key === "print"),
];

/**
 * 화면에서 리본 버튼을 등록한다. 마운트 시 등록, 언마운트 시 정리.
 *
 * onClick 은 항상 최신 핸들러를 호출하도록 ref 로 우회하므로, 매 렌더마다
 * 새 함수를 넘겨도 안전하다. 리본 재렌더는 표시 상태(disabled/hidden/label)가
 * 바뀔 때만 발생한다.
 */
export function useRegisterRibbon(buttons: RibbonButton[]) {
  const setButtons = useRibbon((s) => s.setButtons);
  const clear = useRibbon((s) => s.clear);

  const ref = useRef(buttons);
  ref.current = buttons;

  // 표시 상태 서명 — 이 값이 바뀔 때만 스토어에 다시 push
  // (드롭다운 메뉴 유무/항목이 바뀌어도 다시 등록되도록 라벨을 포함)
  const signature = buttons
    .map(
      (b) =>
        `${b.id ?? b.key}:${b.disabled ? 1 : 0}:${b.hidden ? 1 : 0}:${
          b.wide ? 1 : 0
        }:${b.label ?? ""}:${b.menu?.map((m) => m.label).join(",") ?? ""}`,
    )
    .join("|");

  useEffect(() => {
    setButtons(
      printLast(ref.current).map((b) => {
        // custom 버튼은 한 화면에 여러 개일 수 있어 key 만으로는 구분되지 않는다
        const buttonId = b.id ?? b.key;
        const latest = () => ref.current.find((x) => (x.id ?? x.key) === buttonId);

        return {
          ...b,
          // 등록 시점이 아니라 호출 시점의 핸들러를 찾아 실행 → 오래된 클로저 방지
          onClick: () => latest()?.onClick(),
          // 드롭다운 항목도 동일하게 최신 핸들러로 우회
          menu: b.menu?.map((item, i) => ({
            label: item.label,
            onClick: () => latest()?.menu?.[i]?.onClick(),
          })),
        };
      }),
    );
    return () => clear();
  }, [signature, setButtons, clear]);
}
