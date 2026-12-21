import { TabHomeIcon } from "@/shared/assets/images/icons/navbar";
import { homeSidebarData, useSidebarTabs } from "@/widgets/sidebar/model";

/**
 * VER.3 C(fix): 탭 바 좌측 홈 버튼 (UI GUIDE 02. Tab — 아이콘 1).
 * 클릭 시 홈으로 이동/홈 탭 활성화.
 */
export const HomeTab = () => {
  const { onSidebarItemSelect } = useSidebarTabs();

  return (
    <div className="navbar__tablist">
      <button
        type="button"
        className="navbar__tablist-toggle"
        aria-label="홈"
        onClick={() => onSidebarItemSelect(homeSidebarData[0])}
      >
        <TabHomeIcon />
      </button>
    </div>
  );
};
