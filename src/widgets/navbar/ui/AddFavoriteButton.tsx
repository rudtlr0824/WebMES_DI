import { TabStarIcon } from "@/shared/assets/images/icons/navbar";
import { useFavoritesStore, useTabsStore } from "@/widgets/sidebar/model";

/**
 * VER.3 C(fix): 탭 바 우측 즐겨찾기 "추가" 별 (UI GUIDE 02. Tab — 아이콘 3, 디자이너 확인 2026-07-14).
 * 현재(활성) 화면을 즐겨찾기에 추가/해제(토글). 별 상태는 현재 화면 기준:
 * 즐겨찾기됨=채운 별 / 아님=빈 별. (좌측 별은 목록 열기 담당)
 */
export const AddFavoriteButton = () => {
  const activeTab = useTabsStore((s) => s.activeTab);
  const { favorites, toggleFavorite } = useFavoritesStore();

  const isFavorite =
    !!activeTab && favorites.some((f) => f.id === activeTab.id);

  return (
    <div className="navbar__tablist">
      <button
        type="button"
        className={`navbar__tablist-toggle navbar__tablist-toggle--star ${
          isFavorite ? "navbar__tablist-toggle--fav" : ""
        }`}
        aria-label={isFavorite ? "즐겨찾기 해제" : "즐겨찾기 추가"}
        aria-pressed={isFavorite}
        disabled={!activeTab}
        onClick={() => activeTab && toggleFavorite(activeTab)}
      >
        <TabStarIcon />
      </button>
    </div>
  );
};
