import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { MenuFavoritesIcon } from "@/shared/assets/images/icons/sidebar";
import {
  useFavoritesStore,
  useSidebarTabs,
  sidebarIcons,
} from "@/widgets/sidebar/model";

/**
 * VER.3 C-3: 즐겨찾기(Favorites) 드롭다운 — 탭 바 우측 ⭐ 버튼.
 * 즐겨찾기한 메뉴 목록을 보여 주고, 클릭하면 탭으로 열고 이동한다 (UI GUIDE 02. Tab).
 * 추가/해제는 탭 우클릭 메뉴(C-2)의 "즐겨찾기 추가/해제"에서 처리한다.
 */
export const FavoritesMenu = () => {
  const { favorites, removeFavorite } = useFavoritesStore();
  const { onSidebarItemSelect } = useSidebarTabs();

  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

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
    <div className="navbar__tablist navbar__tablist--start" ref={rootRef}>
      <button
        type="button"
        className="navbar__tablist-toggle navbar__tablist-toggle--fav"
        aria-label="즐겨찾기 목록"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        {/* 좌측 별 = 즐겨찾기 "목록 열기" (항상 채운 별). 추가/해제 상태는 우측 별 담당 */}
        <MenuFavoritesIcon />
      </button>

      {open && (
        <div className="navbar__tablist-menu" role="menu">
          {favorites.length === 0 ? (
            <div className="navbar__tablist-empty">즐겨찾기가 없습니다</div>
          ) : (
            favorites.map((item) => (
              <div
                key={item.id}
                role="menuitem"
                className="navbar__tablist-item"
                onClick={() => {
                  onSidebarItemSelect(item);
                  setOpen(false);
                }}
              >
                <span className="navbar__tablist-item-icon">
                  {sidebarIcons[item.type as keyof typeof sidebarIcons]}
                </span>
                <span className="navbar__tablist-item-title">{item.name}</span>
                <X
                  className="navbar__tablist-item-close"
                  size={12}
                  color="#B4B5B9"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFavorite(item.id);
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
