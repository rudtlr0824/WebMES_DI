import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowDown14Icon } from "@/shared/assets/images/icons";
import { REQUEST_STATUSES, requestStatusName } from "./request-status";

const statusModifier = (name: string) =>
  name === "진행중" ? "progress" : name === "완료" ? "done" : "received";

type StatusCellProps = {
  name: string | null | undefined;
  code: string | null | undefined;
  /** 고르면 바로 저장한다 (2026-10-13 결정) — 진행 중이면 다시 고를 수 없다 */
  onChange: (code: string) => void;
  disabled?: boolean;
};

/**
 * [1001] 상태 칸 — 시안 7026:73141: 글자(왼쪽) + `Icon/Arrow down` 14(오른쪽), 안쪽 4/8.
 * 신규 Body-14-R #414956 · 진행중 Body-14-M #0075FF · 완료 Body-14-R #B4B5B9.
 * 누르면 칸 바로 아래에 목록(7026:73240)이 열린다. 그리드 칸은 넘치는 것을 잘라
 * 끝 줄에서 목록이 가려지므로 body 에 띄워 칸 위치에 맞춘다.
 */
export const StatusCell = ({
  name,
  code,
  onChange,
  disabled,
}: StatusCellProps) => {
  const cellRef = useRef<HTMLButtonElement>(null);
  const label = requestStatusName(code, name);
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (!rect) return;
    const close = (e: Event) => {
      if (e.type === "keydown" && (e as KeyboardEvent).key !== "Escape") return;
      if (
        e.type === "mousedown" &&
        (e.target as Node | null)?.parentElement?.closest(
          ".request-status__list",
        )
      )
        return;
      setRect(null);
    };
    // 스크롤·창 크기가 바뀌면 칸 위치가 달라진다 — 목록을 닫는다
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", close);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", close);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [rect]);

  const toggle = () => {
    if (disabled) return;
    // 목록은 그리드 칸 너비(100) 그대로, 칸 왼쪽 끝에 붙는다 — 버튼은 칸 안쪽 8 안에 있다
    const cell = cellRef.current?.closest("td") ?? cellRef.current;
    setRect((prev) => (prev ? null : (cell?.getBoundingClientRect() ?? null)));
  };

  return (
    <>
      <button
        ref={cellRef}
        type="button"
        className={`request-status request-status--${statusModifier(label)}`}
        aria-haspopup="listbox"
        aria-expanded={rect != null}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={toggle}
      >
        <span className="request-status__text">{label}</span>
        <ArrowDown14Icon className="request-status__arrow" aria-hidden />
      </button>
      {rect &&
        createPortal(
          <ul
            className="request-status__list"
            role="listbox"
            style={{ left: rect.left, top: rect.bottom, width: rect.width }}
          >
            {REQUEST_STATUSES.map((status) => (
              <li key={status.name}>
                <button
                  type="button"
                  role="option"
                  aria-selected={status.code != null && status.code === code}
                  className="request-status__option"
                  disabled={status.code == null}
                  onClick={() => {
                    setRect(null);
                    if (status.code && status.code !== code)
                      onChange(status.code);
                  }}
                >
                  {status.name}
                </button>
              </li>
            ))}
          </ul>,
          document.body,
        )}
    </>
  );
};
