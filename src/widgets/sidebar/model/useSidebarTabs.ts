import { useTabsStore } from "./store";
import type { SidebarItem } from "./types";
import { useNavigate } from "react-router";

export const useSidebarTabs = () => {
  const { storedTabs, setStoredTabs, setActiveTab, activeTab } = useTabsStore();

  const navigate = useNavigate();

  const onSidebarItemSelect = (item: SidebarItem) => {
    if (item.path && !item.expandable) navigate(item.path);

    const haveItem = storedTabs.some((el) => el.id === item.id);

    if (!item.expandable) {
      sessionStorage.setItem("active-tab", JSON.stringify(item));
      setActiveTab(item);
    }

    if (!item.expandable && !haveItem) {
      const arr = [...storedTabs, item];
      sessionStorage.setItem(
        "stored-tabs",
        arr.length ? JSON.stringify(arr) : "",
      );
      setStoredTabs(arr);
    }
  };

  // VER.3 C-1: 탭 바·탭 목록에서 탭 선택 — 활성 탭을 세션에도 저장한다.
  // 저장하지 않으면 새로고침 시 Sidebar 복원 로직이 세션에 남아 있는
  // 이전 탭으로 되돌려 보낸다
  const handleSelectTab = (item: SidebarItem) => {
    sessionStorage.setItem("active-tab", JSON.stringify(item));
    setActiveTab(item);
    navigate(item.path ?? "/");
  };

  const handleRemoveItem = (item: SidebarItem) => {
    const filtered = storedTabs.filter((el) => el.id !== item.id);
    if (filtered.length) {
      sessionStorage.setItem("stored-tabs", JSON.stringify(filtered));
      setStoredTabs(filtered);
    } else {
      navigate("/");
    }

    const lastItem = filtered.at(-1);

    if (lastItem) {
      sessionStorage.setItem("active-tab", JSON.stringify(lastItem));
      setActiveTab(lastItem);
      navigate(lastItem.path ?? "/");
    }
  };

  // VER.3 C-3: 탭 드래그로 순서 변경 — 새 순서를 세션에도 저장해
  // 새로고침 후에도 사용자가 정렬한 순서가 유지되도록 한다
  const handleReorderTabs = (tabs: SidebarItem[]) => {
    sessionStorage.setItem("stored-tabs", JSON.stringify(tabs));
    setStoredTabs(tabs);
  };

  // VER.3 C-2: 탭 우클릭 메뉴 — 선택 탭만 남기고 나머지 닫기
  const handleCloseOthers = (item: SidebarItem) => {
    const kept = [item];
    sessionStorage.setItem("stored-tabs", JSON.stringify(kept));
    setStoredTabs(kept);
    sessionStorage.setItem("active-tab", JSON.stringify(item));
    setActiveTab(item);
    navigate(item.path ?? "/");
  };

  // VER.3 C-2: 탭 우클릭 메뉴 — 모든 탭 닫기
  const handleCloseAll = () => {
    sessionStorage.setItem("stored-tabs", "");
    setStoredTabs([]);
    sessionStorage.removeItem("active-tab");
    setActiveTab(null);
    navigate("/");
  };

  return {
    onSidebarItemSelect,
    handleSelectTab,
    handleRemoveItem,
    handleReorderTabs,
    handleCloseOthers,
    handleCloseAll,
    activeTab,
  };
};
