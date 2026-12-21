import {
  TabDoubleDownIcon,
  TabDoubleUpIcon,
} from "@/shared/assets/images/icons/navbar";
import { useRibbonCollapse } from "@/features/ribbon";

/**
 * VER.3 C-4: 리본 접기/펼치기 토글 — 탭 바 우측 끝 버튼 (UI GUIDE 02. Tab).
 * VER.4 (유진선 2026-10-21 "리본 메뉴 접는 아이콘 수정"): ▾ 대신 겹화살표.
 * 리본이 펼쳐진 시안(7306:77541 · [1305] 7321:83292)은 `double-down`,
 * 따로 그린 탭 바(7306:77229)는 `double-up` — 예전 ▼/▲ 와 같은 방향으로 쓴다.
 */
export const RibbonCollapseToggle = () => {
  const collapsed = useRibbonCollapse((s) => s.collapsed);
  const toggle = useRibbonCollapse((s) => s.toggle);

  return (
    <div className="navbar__tablist">
      <button
        type="button"
        className="navbar__tablist-toggle"
        aria-label={collapsed ? "리본 펼치기" : "리본 접기"}
        aria-pressed={collapsed}
        onClick={toggle}
      >
        {collapsed ? <TabDoubleUpIcon /> : <TabDoubleDownIcon />}
      </button>
    </div>
  );
};
