export type SidebarItem = {
  id: string;
  name: string;
  /** VER.4 왼쪽 아이콘 메뉴 · 펼침 메뉴 머리에 쓰는 짧은 이름 (1뎁스만, 예: `시스템관리` → `시스템`) */
  shortName?: string;
  customIcon?: React.ReactNode;
  expandable?: boolean;
  categoryId?: string;
  path?: string;
  type?: string;
};

export type TabsStore = {
  activeTab: SidebarItem | null;
  setActiveTab: (payload: SidebarItem | null) => void;
  storedTabs: SidebarItem[];
  setStoredTabs: (payload: SidebarItem[]) => void;
};
