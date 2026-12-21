import { useEffect } from "react";

type TabContextMenuProps = {
  x: number;
  y: number;
  isFavorite: boolean;
  onClose: () => void;
  onToggleFavorite: () => void;
  onCloseTab: () => void;
  onCloseAll: () => void;
};

/**
 * VER.3: 탭 우클릭 컨텍스트 메뉴 (UI GUIDE 02. Tab — Figma "Component 5" node 6103:54873).
 * 항목: 즐겨찾기 추가/해제 · 닫기 · 모두 닫기 (디자이너 확인 2026-07-14: 모두 닫기만 추가).
 */
export const TabContextMenu = ({
  x,
  y,
  isFavorite,
  onClose,
  onToggleFavorite,
  onCloseTab,
  onCloseAll,
}: TabContextMenuProps) => {
  // 바깥 클릭 / 스크롤 / 리사이즈 / Esc 로 닫기
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onClose);
    document.addEventListener("scroll", onClose, true);
    window.addEventListener("resize", onClose);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", onClose);
      document.removeEventListener("scroll", onClose, true);
      window.removeEventListener("resize", onClose);
      document.removeEventListener("keydown", handleKey);
    };
  }, [onClose]);

  const run = (action: () => void) => () => {
    action();
    onClose();
  };

  return (
    <div
      className="tab-context-menu"
      role="menu"
      style={{ left: x, top: y }}
      // 메뉴 내부 mousedown 은 바깥-닫기로 전파되지 않게
      onMouseDown={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        role="menuitem"
        className="tab-context-menu__item"
        onClick={run(onToggleFavorite)}
      >
        {isFavorite ? "즐겨찾기 해제" : "즐겨찾기 추가"}
      </button>
      <button
        type="button"
        role="menuitem"
        className="tab-context-menu__item"
        onClick={run(onCloseTab)}
      >
        닫기
      </button>
      <button
        type="button"
        role="menuitem"
        className="tab-context-menu__item"
        onClick={run(onCloseAll)}
      >
        모두 닫기
      </button>
    </div>
  );
};
