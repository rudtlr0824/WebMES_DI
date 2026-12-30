export type SidebarItem = {
  id: string;
  name: string;
  aliases?: string[];
  /** 경로가 아직 없는 사업계획서 항목 */
  pending?: boolean;
  /** 이 항목부터 그룹 하단의 기존 메뉴 */
  startsExtras?: boolean;
  startsRelated?: boolean;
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
