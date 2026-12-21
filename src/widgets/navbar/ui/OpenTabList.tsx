import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { TabWindowIcon } from "@/shared/assets/images/icons/navbar";
import { useSidebarTabs, useTabsStore, sidebarIcons } from "@/widgets/sidebar/model";

/**
 * VER.3 C-1: 열린 탭 목록 (Open-tab list) — 탭 바 우측의 드롭다운.
 * 탭이 많아 바에서 넘칠 때 모든 열린 탭을 목록으로 보여 준다 (UI GUIDE 02. Tab).
 * 항목 클릭 → 해당 탭 활성화(+경로 이동), 활성 탭은 Figma 드롭다운과 동일하게 강조.
 */
export const OpenTabList = () => {
  const { storedTabs, activeTab } = useTabsStore();
  const { handleSelectTab, handleRemoveItem } = useSidebarTabs();

  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // 바깥 클릭 시 닫기
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [open]);

  return (
    <div className="navbar__tablist" ref={rootRef}>
      <button
        type="button"
        className="navbar__tablist-toggle"
        aria-label="열린 탭 목록"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <TabWindowIcon />
      </button>

      {open && (
        <div className="navbar__tablist-menu" role="menu">
          {storedTabs.length === 0 ? (
            <div className="navbar__tablist-empty">열린 탭이 없습니다</div>
          ) : (
            storedTabs.map((tab) => (
              <div
                key={tab.id}
                role="menuitem"
                className={`navbar__tablist-item ${
                  tab.id === activeTab?.id ? "navbar__tablist-item--active" : ""
                }`}
                onClick={() => {
                  handleSelectTab(tab);
                  setOpen(false);
                }}
              >
                <span className="navbar__tablist-item-icon">
                  {sidebarIcons[tab.type as keyof typeof sidebarIcons]}
                </span>
                <span className="navbar__tablist-item-title">{tab.name}</span>
                <X
                  className="navbar__tablist-item-close"
                  size={12}
                  color="#B4B5B9"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveItem(tab);
                  }}
                />
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
