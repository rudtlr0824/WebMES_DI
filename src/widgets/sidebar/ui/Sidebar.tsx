import "./sidebar.scss";
import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type SVGProps,
} from "react";
import { useLocation, useNavigate } from "react-router";
import { useAuthStore } from "@/entities/auth";
import {
  type SidebarItem,
  getExpandedAncestorKeys,
  homeSidebarData,
  sidebarData,
  linkedMenus,
  restoreMenus,
  useFavoritesStore,
  useSidebarTabs,
  useTabsStore,
} from "@/widgets/sidebar/model";
import {
  FlyoutCloseIcon,
  FlyoutDeleteIcon,
  FlyoutGroupCollapsedIcon,
  FlyoutGroupExpandedIcon,
  FlyoutPinIcon,
  RailAgentFillIcon,
  RailAgentIcon,
  RailBasicCodeIcon,
  RailFavoritesIcon,
  RailHomeIcon,
  RailMaterialIcon,
  RailMonitoringIcon,
  RailProductionIcon,
  RailPurchaseIcon,
  RailQualityIcon,
  RailSalesIcon,
  RailSearchIcon,
  RailSettingsIcon,
  sidebarSearchUrl,
} from "@/shared/assets/images/icons/sidebar";

type SvgIcon = ComponentType<SVGProps<SVGSVGElement>>;

/** 왼쪽 아이콘 메뉴의 검색 — 메뉴 데이터에는 없는 칸이라 따로 둔다 */
const SEARCH_KEY = "search";
const searchKey = (text: string) => text.toLowerCase().replace(/[\s/()·]/g, "");

/**
 * 최근 검색 — 검색으로 연 메뉴를 사용자마다 이 브라우저에 남긴다 (시안 7437:80569 `최근` ·
 * `전체 삭제` · 줄마다 휴지통, 유진선 [Front] 수정사항 3). 메뉴 이름이 바뀌어도 맞게 id 로 둔다
 */
const RECENT_LIMIT = 10;
const recentStorageKey = (userId: string) => `sidebar-recent-search:${userId || "guest"}`;

const readRecent = (key: string): string[] => {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
};

const writeRecent = (key: string, ids: string[]) => {
  try {
    localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    // 저장소를 못 쓰면 이번 화면에서만 남는다
  }
};
/** 즐겨찾기 1뎁스 id — 하위는 즐겨찾기 스토어에서 채운다 */
const FAVORITES_ID = "1";

/** 1뎁스 아이콘 — 시안 7284:75330 순서 (재무관리는 2026-10-16 영업관리로 합쳐져 없다) */
const RAIL_ICONS: Record<string, SvgIcon> = {
  "0-1": RailAgentIcon,
  "1-1": RailHomeIcon,
  [FAVORITES_ID]: RailFavoritesIcon,
  "2": RailBasicCodeIcon,
  "5": RailSalesIcon,
  "6": RailProductionIcon,
  "7": RailPurchaseIcon,
  "8": RailMaterialIcon,
  "9": RailQualityIcon,
  "di-equipment": RailSettingsIcon,
  "di-kpi": RailMonitoringIcon,
};

/**
 * 활성일 때 따로 그리는 아이콘 — 에이전트만 채운 아이콘이다.
 * 나머지는 선 아이콘 그대로 색만 바뀐다 (유진선 2026-10-21: 활성 = 채움/선 + SemiBold 12)
 */
const RAIL_ACTIVE_ICONS: Record<string, SvgIcon> = {
  "0-1": RailAgentFillIcon,
};

/** 펼침 메뉴 고정 여부 — 이 브라우저에만 기억한다 */
const PIN_STORAGE_KEY = "sidebar-flyout-pinned";

const readPinned = () => {
  try {
    return localStorage.getItem(PIN_STORAGE_KEY) !== "false";
  } catch {
    return true;
  }
};

const writePinned = (pinned: boolean) => {
  try {
    localStorage.setItem(PIN_STORAGE_KEY, String(pinned));
  } catch {
    // 저장소를 못 쓰면 이번 화면에서만 기억한다
  }
};

const childrenOf = (parentId: string) =>
  sidebarData.filter((item) => item.categoryId === parentId);

const isGroup = (item: SidebarItem) =>
  Boolean(item.expandable) && childrenOf(item.id).length > 0;

/** 그 1뎁스 아래의 모든 묶음 (2 · 3뎁스) */
const groupIdsUnder = (rootId: string): string[] =>
  childrenOf(rootId)
    .filter(isGroup)
    .flatMap((group) => [group.id, ...groupIdsUnder(group.id)]);

/** 그 메뉴가 속한 1뎁스 id (1뎁스면 자기 자신) */
const rootIdOf = (id: string) =>
  getExpandedAncestorKeys(id, sidebarData)[0] ?? id;

const railItems = sidebarData.filter((item) => !item.categoryId);

/**
 * VER.4 왼쪽 메뉴 — 시안 7284:75311 (접힘) · 7069:69937 (검색) · 7257:75047 (품질) ·
 * 7069:70364 (기초코드).
 * 왼쪽 68 아이콘 메뉴: `메뉴` 머리 32 + 1뎁스 60 씩. 하위가 있는 1뎁스(와 검색)를 누르면
 * 오른쪽에 240 펼침 메뉴가 열리고 화면이 그만큼 밀린다. 하위가 없는 1뎁스(에이전트 · 메인홈)는
 * 바로 연다. 펼침 메뉴 머리의 핀이 켜져 있으면(기본) 메뉴를 골라도 열린 채로, 꺼져 있으면 닫힌다.
 * 핀을 끄는 순간에도 닫힌다.
 */
export const Sidebar = () => {
  const { onSidebarItemSelect, activeTab } = useSidebarTabs();
  const { setStoredTabs, setActiveTab } = useTabsStore();
  const { favorites } = useFavoritesStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [flyout, setFlyout] = useState<string | null>(null);
  const [pinned, setPinned] = useState(readPinned);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const flyoutBodyRef = useRef<HTMLDivElement>(null);

  const userId = useAuthStore((s) => s.user?.usrId ?? "");
  const recentKey = recentStorageKey(userId);
  const [recent, setRecent] = useState(() => ({ key: recentKey, ids: readRecent(recentKey) }));
  // 다른 사용자로 로그인하면 그 사람의 기록을 읽는다
  const recentIds = recent.key === recentKey ? recent.ids : readRecent(recentKey);
  const saveRecent = (ids: string[]) => {
    setRecent({ key: recentKey, ids });
    writeRecent(recentKey, ids);
  };
  // ↑↓ 로 고른 줄 — 검색어가 바뀌면 처음부터
  const [cursor, setCursor] = useState(-1);

  // 새로고침 — 세션에 남은 탭과 활성 탭을 되살린다 (VER.3 때와 같다)
  useEffect(() => {
    const tabs = restoreMenus(sessionStorage.getItem("stored-tabs"));
    const [active] = restoreMenus(sessionStorage.getItem("active-tab"));
    const home = homeSidebarData[0];
    const direct = pathname === home.path ? undefined :
      Array.from(linkedMenus.values()).find((item) => item.path === pathname);
    const current = direct ?? active ?? home;
    const restored = tabs.length ? tabs : [home];
    if (!restored.some((tab) => tab.id === current.id)) restored.push(current);
    setStoredTabs(restored);
    setActiveTab(current);
    if (direct) {
      sessionStorage.setItem("active-tab", JSON.stringify(current));
      sessionStorage.setItem("stored-tabs", JSON.stringify(restored));
    } else if (active?.path && active.path !== pathname) {
      navigate(active.path);
    }
  }, []);

  // 활성 탭이 든 묶음은 펼쳐 둔다 — 탭 바에서 골라도 펼침 메뉴에서 바로 보인다
  useEffect(() => {
    const id = activeTab?.id;
    if (!id) return;
    const groups = getExpandedAncestorKeys(id, sidebarData).slice(1);
    if (!groups.length) return;
    setExpanded((prev) => {
      if (groups.every((g) => prev.has(g))) return prev;
      return new Set([...prev, ...groups]);
    });
  }, [activeTab?.id]);

  // 펼침 메뉴를 열면 그 아래 묶음을 모두 펼친 채로 보여 준다 — 검수3 디자인 #35
  // (2026-10-22, 예: 자재 · 품질). 연 동안 접은 묶음은 접힌 채로 두고, 다시 열면 또 다 펼친다
  useEffect(() => {
    if (!flyout || flyout === SEARCH_KEY) return;
    const groups = groupIdsUnder(flyout);
    if (!groups.length) return;
    setExpanded((prev) => {
      if (groups.every((g) => prev.has(g))) return prev;
      return new Set([...prev, ...groups]);
    });
  }, [flyout]);

  // 펼침 메뉴를 열면 고른 메뉴가 보이도록 굴린다 (이미 보이면 그대로)
  useEffect(() => {
    if (!flyout) return;
    flyoutBodyRef.current
      ?.querySelector(".flyout__row.is-active")
      ?.scrollIntoView({ block: "nearest" });
  }, [flyout]);

  const activeRoot = activeTab?.id ? rootIdOf(activeTab.id) : null;
  const highlighted = flyout ?? activeRoot;

  const { available, pending } = useMemo(() => {
    const term = searchKey(query);
    const matches = term
      ? sidebarData.filter((item) =>
          !item.expandable && [item.name, ...(item.aliases ?? [])].some(
            (label) => searchKey(label).includes(term),
          ),
        )
      : [];
    return {
      available: matches.filter((item) => item.path && !item.pending),
      pending: matches.filter((item) => item.pending),
    };
  }, [query]);

  const recentItems = recentIds
    .map((id) => linkedMenus.get(id))
    .filter((item): item is SidebarItem => Boolean(item));

  // 키보드와 최근 검색은 실제로 열 수 있는 항목만 대상으로 한다.
  const searchList = query.trim() ? available : recentItems;

  // ↑↓ 로 고른 줄이 보이도록 굴린다
  useEffect(() => {
    if (cursor < 0) return;
    flyoutBodyRef.current
      ?.querySelector(".flyout__search-list .is-cursor")
      ?.scrollIntoView({ block: "nearest" });
  }, [cursor]);

  const openItem = (item: SidebarItem) => {
    onSidebarItemSelect(item);
    if (!pinned) setFlyout(null);
  };

  /** 검색 결과 · 최근 검색에서 연 메뉴는 최근 검색 맨 위로 올린다 */
  const openFromSearch = (item: SidebarItem) => {
    saveRecent([item.id, ...recentIds.filter((id) => id !== item.id)].slice(0, RECENT_LIMIT));
    setCursor(-1);
    openItem(item);
  };

  const onSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setQuery("");
      setCursor(-1);
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!searchList.length) return;
      const last = searchList.length - 1;
      setCursor((current) =>
        e.key === "ArrowDown" ? Math.min(current + 1, last) : Math.max(current - 1, 0),
      );
      return;
    }
    if (e.key === "Enter") {
      // 고른 줄이 없으면 결과의 첫 줄을 연다
      const target = searchList[cursor] ?? (query.trim() ? searchList[0] : undefined);
      if (target) openFromSearch(target);
    }
  };

  const onRailClick = (key: string, item?: SidebarItem) => {
    // 하위가 없는 1뎁스는 바로 연다. 그 자체가 갈 곳이라 핀과 상관없이 다른 묶음의
    // 펼침 메뉴를 닫는다 — 고정된 채 열어 두면 화면은 에이전트인데 왼쪽에는 펼침 메뉴의
    // 시스템이 골라진 채로 남았다 (2026-10-21)
    if (item && !item.expandable) {
      onSidebarItemSelect(item);
      setFlyout(null);
      return;
    }
    setFlyout((current) => (current === key ? null : key));
  };

  // 고정을 풀면 펼침 메뉴도 바로 닫는다 (유진선 2026-10-21: "핀 해제시 닫힘")
  const togglePinned = () => {
    const next = !pinned;
    setPinned(next);
    writePinned(next);
    if (!next) setFlyout(null);
  };

  const toggleGroup = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const renderLeaf = (item: SidebarItem, nested: boolean) => (
    <button
      key={item.id}
      type="button"
      className={[
        "flyout__row",
        nested ? "flyout__row--nested" : "flyout__row--item",
        activeTab?.id === item.id ? "is-active" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      disabled={item.pending}
      title={item.aliases?.join(" · ")}
      onClick={() => openItem(item)}
    >
      <span>{item.name}</span>
      {item.pending && <span className="flyout__pending">준비 중</span>}
    </button>
  );

  const renderEntry = (item: SidebarItem) => {
    if (!isGroup(item)) return renderLeaf(item, false);
    const open = expanded.has(item.id);
    return (
      <div
        key={item.id}
        className={`flyout__group${open ? " is-open" : ""}`}
      >
        <button
          type="button"
          className="flyout__row flyout__row--group"
          aria-expanded={open}
          onClick={() => toggleGroup(item.id)}
        >
          {open ? (
            <FlyoutGroupExpandedIcon className="flyout__arrow" aria-hidden />
          ) : (
            <FlyoutGroupCollapsedIcon className="flyout__arrow" aria-hidden />
          )}
          <span>{item.name}</span>
        </button>
        {open && childrenOf(item.id).map((child) => renderLeaf(child, true))}
      </div>
    );
  };

  const renderChildren = (parentId: string) =>
    childrenOf(parentId).map((item) => (
      <Fragment key={item.id}>
        {item.startsExtras && <div className="flyout__extras">기존 메뉴</div>}
        {item.startsRelated && <div className="flyout__extras">관련 업무</div>}
        {renderEntry(item)}
      </Fragment>
    ));

  const flyoutTitle =
    flyout === SEARCH_KEY
      ? "검색"
      : (railItems.find((item) => item.id === flyout)?.name ?? "");

  return (
    <aside className={`sidebar${flyout ? " has-flyout" : ""}`}>
      <nav className="sidebar__rail" aria-label="메뉴">
        <div className="sidebar__rail-head">메뉴</div>
        <div className="sidebar__rail-list">
          <RailButton
            label="검색"
            Icon={RailSearchIcon}
            active={highlighted === SEARCH_KEY}
            onClick={() => onRailClick(SEARCH_KEY)}
          />
          {railItems.map((item) => {
            const Icon = RAIL_ICONS[item.id];
            if (!Icon) return null;
            return (
              <RailButton
                key={item.id}
                label={item.shortName ?? item.name}
                Icon={Icon}
                ActiveIcon={RAIL_ACTIVE_ICONS[item.id]}
                active={highlighted === item.id}
                onClick={() => onRailClick(item.id, item)}
              />
            );
          })}
        </div>
      </nav>

      {flyout && (
        <section className="flyout" aria-label={flyoutTitle}>
          <header className="flyout__head">
            <span className="flyout__title">{flyoutTitle}</span>
            <div className="flyout__actions">
              <button
                type="button"
                className={`flyout__icon-btn${pinned ? " is-pinned" : ""}`}
                aria-pressed={pinned}
                title={pinned ? "고정 해제" : "고정"}
                aria-label={pinned ? "고정 해제" : "고정"}
                onClick={togglePinned}
              >
                <FlyoutPinIcon />
              </button>
              <button
                type="button"
                className="flyout__icon-btn"
                title="닫기"
                aria-label="닫기"
                onClick={() => setFlyout(null)}
              >
                <FlyoutCloseIcon />
              </button>
            </div>
          </header>

          <div ref={flyoutBodyRef} className="flyout__body">
            {flyout === SEARCH_KEY ? (
              <>
                <div className="flyout__search">
                  <input
                    className="flyout__search-input"
                    value={query}
                    autoFocus
                    aria-label="메뉴 검색"
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setCursor(-1);
                    }}
                    onKeyDown={onSearchKeyDown}
                  />
                  <img
                    className="flyout__search-icon"
                    src={sidebarSearchUrl}
                    alt=""
                    aria-hidden
                    draggable={false}
                  />
                </div>
                {!query.trim() && recentItems.length > 0 && (
                  <div className="flyout__recent-head">
                    <span>최근</span>
                    <button
                      type="button"
                      className="flyout__recent-clear"
                      onClick={() => {
                        saveRecent([]);
                        setCursor(-1);
                      }}
                    >
                      전체 삭제
                    </button>
                  </div>
                )}
                <div className="flyout__search-list">
                  {searchList.map((item, index) => (
                    <div
                      key={item.id}
                      className={`flyout__search-row${index === cursor ? " is-cursor" : ""}`}
                    >
                      <button
                        type="button"
                        className={[
                          "flyout__row",
                          "flyout__row--item",
                          activeTab?.id === item.id ? "is-active" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                        onClick={() => openFromSearch(item)}
                      >
                        {item.name}
                      </button>
                      {!query.trim() && (
                        <button
                          type="button"
                          className="flyout__recent-delete"
                          title="삭제"
                          aria-label={`최근 검색 ${item.name} 삭제`}
                          onClick={() => {
                            saveRecent(recentIds.filter((id) => id !== item.id));
                            setCursor(-1);
                          }}
                        >
                          <FlyoutDeleteIcon aria-hidden />
                        </button>
                      )}
                    </div>
                  ))}
                  {pending.map((item) => renderLeaf(item, false))}
                </div>
              </>
            ) : flyout === FAVORITES_ID ? (
              favorites.map((item) => renderLeaf(item, false))
            ) : (
              renderChildren(flyout)
            )}
          </div>
        </section>
      )}
    </aside>
  );
};

type RailButtonProps = {
  label: string;
  Icon: SvgIcon;
  /** 활성일 때 Icon 대신 그린다 (없으면 Icon) */
  ActiveIcon?: SvgIcon;
  active: boolean;
  onClick: () => void;
};

const RailButton = ({
  label,
  Icon,
  ActiveIcon,
  active,
  onClick,
}: RailButtonProps) => {
  const Shown = active && ActiveIcon ? ActiveIcon : Icon;
  return (
    <button
      type="button"
      className={`sidebar__rail-item${active ? " is-active" : ""}`}
      aria-current={active || undefined}
      onClick={onClick}
    >
      <Shown className="sidebar__rail-icon" aria-hidden />
      <span className="sidebar__rail-label">{label}</span>
    </button>
  );
};
