import "./navbar.scss";
import {
  useSidebarTabs,
  useTabsStore,
  useFavoritesStore,
  sidebarIcons,
  type SidebarItem,
} from "@/widgets/sidebar/model";
import { HomeTab } from "./HomeTab";
import { OpenTabList } from "./OpenTabList";
import { FavoritesMenu } from "./FavoritesMenu";
import { AddFavoriteButton } from "./AddFavoriteButton";
import { RibbonCollapseToggle } from "./RibbonCollapseToggle";
import { TabContextMenu } from "./TabContextMenu";
import {
  TabArrowLeftIcon,
  TabArrowRightIcon,
  TabCloseIcon,
} from "@/shared/assets/images/icons/navbar";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

/** ◀ ▶ 두 칸의 폭 (32 × 2) — 칸을 숨겼을 때 탭이 다 들어가는지 볼 때 쓴다 */
const ARROW_CELLS_WIDTH = 64;

/** 탭 줄의 넘침 — 넘치면 ◀ ▶ 를 보이고, 가려진 탭이 있는 쪽 묶음에 그림자를 준다 */
type TabOverflow = {
  overflowing: boolean;
  hiddenStart: boolean;
  hiddenEnd: boolean;
};

const NO_OVERFLOW: TabOverflow = {
  overflowing: false,
  hiddenStart: false,
  hiddenEnd: false,
};

type TabItemProps = {
  tab: SidebarItem;
  isActive: boolean;
  onClick: () => void;
  onClose: (e: React.MouseEvent) => void;
  onContextMenu: (e: React.MouseEvent) => void;
  activeItemRef: React.RefObject<HTMLLIElement | null>;
};

function SortableTabItem({
  tab,
  isActive,
  onClick,
  onClose,
  onContextMenu,
  activeItemRef,
}: TabItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: tab.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <li
      ref={(node) => {
        setNodeRef(node);
        if (isActive && node) {
          activeItemRef.current = node;
        }
      }}
      style={style}
      {...attributes}
      {...listeners}
      className={`navbar__list-item ${
        isActive ? "navbar__list-item--active" : ""
      }`}
      onClick={onClick}
      onContextMenu={onContextMenu}
    >
      {/* Figma FilterArea 탭: [아이콘 16 + 8 + 제목] 은 세로 가운데,
          닫기(8) 는 위쪽에 붙는다 */}
      <span className="navbar__item-main">
        <span className="navbar__item-icon">
          {sidebarIcons[tab.type as keyof typeof sidebarIcons]}
        </span>
        <span className="navbar__item-title">{tab.name}</span>
      </span>

      <TabCloseIcon className="navbar__item-close-icon" onClick={onClose} />
    </li>
  );
}

export const Navbar = () => {
  const { storedTabs, activeTab } = useTabsStore();

  const {
    handleSelectTab,
    handleRemoveItem,
    handleCloseAll,
    handleReorderTabs,
  } = useSidebarTabs();
  const { favorites, toggleFavorite } = useFavoritesStore();

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const activeItemRef = useRef<HTMLLIElement | null>(null);
  const [overflow, setOverflow] = useState<TabOverflow>(NO_OVERFLOW);
  // 이벤트 안에서 지금 값을 읽으려고 같이 둔다 (setOverflow 할 때만 바꾼다)
  const overflowRef = useRef(overflow);

  // VER.3 C-2: 탭 우클릭 컨텍스트 메뉴 (대상 탭 + 커서 위치)
  const [contextMenu, setContextMenu] = useState<{
    tab: SidebarItem;
    x: number;
    y: number;
  } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
  );

useEffect(() => {
  const container = scrollContainerRef.current;
  const item = activeItemRef.current;

  if (!container || !item) return;

  const containerScrollLeft = container.scrollLeft;
  const containerWidth = container.clientWidth;

  const itemLeft = item.offsetLeft;
  const itemRight = itemLeft + item.offsetWidth;

  const visibleLeft = containerScrollLeft;
  const visibleRight = containerScrollLeft + containerWidth;

  let newScroll = containerScrollLeft;

  // Item cut on left
  if (itemLeft < visibleLeft) {
    newScroll = itemLeft;
  }

  // Item cut on right
  else if (itemRight > visibleRight) {
    newScroll = itemRight - containerWidth;
  }

  container.scrollTo({
    left: newScroll,
    behavior: "smooth",
  });
}, [activeTab?.id, storedTabs.length]);

  // VER.4 탭 오버플로우 (유진선 2026-10-21): 탭이 다 안 들어가면 ◀ ▶ 를 보인다.
  // ◀ ▶ 가 보이는 동안은 그 두 칸(64)만큼 좁아지므로, 칸을 빼도 다 들어가면 숨긴다
  const syncOverflow = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const { scrollLeft, scrollWidth, clientWidth } = container;
    const available =
      clientWidth + (overflowRef.current.overflowing ? ARROW_CELLS_WIDTH : 0);
    const overflowing = scrollWidth > available + 1;
    const next: TabOverflow = overflowing
      ? {
          overflowing,
          hiddenStart: scrollLeft > 1,
          hiddenEnd: scrollLeft + clientWidth < scrollWidth - 1,
        }
      : NO_OVERFLOW;
    const prev = overflowRef.current;
    if (
      prev.overflowing !== next.overflowing ||
      prev.hiddenStart !== next.hiddenStart ||
      prev.hiddenEnd !== next.hiddenEnd
    ) {
      overflowRef.current = next;
      setOverflow(next);
    }
  }, []);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    container.addEventListener("scroll", syncOverflow, { passive: true });
    const observer = new ResizeObserver(syncOverflow);
    observer.observe(container);
    return () => {
      container.removeEventListener("scroll", syncOverflow);
      observer.disconnect();
    };
  }, [syncOverflow]);

  // 탭을 열고 닫거나 순서를 바꾸면 폭이 달라진다 — 그려진 다음 프레임에 잰다
  useEffect(() => {
    const frame = requestAnimationFrame(syncOverflow);
    return () => cancelAnimationFrame(frame);
  }, [storedTabs, syncOverflow]);

  /** ◀ ▶ — 가려진 바로 옆 탭 하나가 다 보이도록 민다 */
  const scrollByTab = (direction: -1 | 1) => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const box = container.getBoundingClientRect();
    const items = Array.from(
      container.querySelectorAll<HTMLLIElement>(".navbar__list-item"),
    ).map((item) => {
      const rect = item.getBoundingClientRect();
      return {
        left: rect.left - box.left + container.scrollLeft,
        right: rect.right - box.left + container.scrollLeft,
      };
    });
    const viewLeft = container.scrollLeft;
    const viewRight = viewLeft + container.clientWidth;

    if (direction > 0) {
      const next = items.find((item) => item.right > viewRight + 1);
      if (next) {
        container.scrollTo({
          left: next.right - container.clientWidth,
          behavior: "smooth",
        });
      }
    } else {
      const prev = items.filter((item) => item.left < viewLeft - 1).pop();
      if (prev) container.scrollTo({ left: prev.left, behavior: "smooth" });
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) return;

    const oldIndex = storedTabs.findIndex((t) => t.id === active.id);
    const newIndex = storedTabs.findIndex((t) => t.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    handleReorderTabs(arrayMove(storedTabs, oldIndex, newIndex));
  };

  return (
    <div className="navbar">
      {/* 시안 7306:77229 — 왼쪽 묶음 [홈 · 즐겨찾기 · ◀], 오른쪽 묶음 [▶ · 즐겨찾기 추가 ·
          열린 탭 · 리본]. 가려진 탭이 있는 쪽 묶음만 그림자 (첫 탭이 보이는 7306:77541 은
          왼쪽 그림자가 없다) */}
      <div
        className={`navbar__group navbar__group--start${
          overflow.hiddenStart ? " navbar__group--shadow" : ""
        }`}
      >
        <HomeTab />
        <FavoritesMenu />
        {overflow.overflowing && (
          <div className="navbar__tablist">
            <button
              type="button"
              className="navbar__tablist-toggle"
              aria-label="이전 탭"
              onClick={() => scrollByTab(-1)}
            >
              <TabArrowLeftIcon />
            </button>
          </div>
        )}
      </div>
      <div className="navbar__scrollbar" ref={scrollContainerRef}>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={storedTabs.map((t) => t.id)}
            strategy={horizontalListSortingStrategy}
          >
            <ul
              className="navbar__list"
              {...(storedTabs.length > 0 && { "data-has-items": true })}
            >
              {storedTabs.map((tab) => (
                <SortableTabItem
                  key={tab.id}
                  tab={tab}
                  isActive={tab.id === activeTab?.id}
                  activeItemRef={activeItemRef}
                  onClick={() => handleSelectTab(tab)}
                  onClose={(e) => {
                    e.stopPropagation();
                    handleRemoveItem(tab);
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setContextMenu({ tab, x: e.clientX, y: e.clientY });
                  }}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      </div>
      <div
        className={`navbar__group navbar__group--end${
          overflow.hiddenEnd ? " navbar__group--shadow" : ""
        }`}
      >
        {overflow.overflowing && (
          <div className="navbar__tablist">
            <button
              type="button"
              className="navbar__tablist-toggle"
              aria-label="다음 탭"
              onClick={() => scrollByTab(1)}
            >
              <TabArrowRightIcon />
            </button>
          </div>
        )}
        <AddFavoriteButton />
        <OpenTabList />
        <RibbonCollapseToggle />
      </div>

      {contextMenu && (
        <TabContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          isFavorite={favorites.some((f) => f.id === contextMenu.tab.id)}
          onClose={() => setContextMenu(null)}
          onToggleFavorite={() => toggleFavorite(contextMenu.tab)}
          onCloseTab={() => handleRemoveItem(contextMenu.tab)}
          onCloseAll={() => handleCloseAll()}
        />
      )}
    </div>
  );
};
