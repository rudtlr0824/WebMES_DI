import "./styles.scss";
import { useEffect, useMemo, useRef, useState } from "react";
import { TreeView } from "devextreme-react";
import type { TreeViewRef } from "devextreme-react/tree-view";
import { File16Icon, Folder20Icon } from "@/shared/assets/images";
import { ConfirmPopup, PanelHeader } from "@/shared";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import { useUserManagement } from "../../model/store";
import {
  useDeleteSysUserGroup,
  useSysUserList,
} from "@/entities/sys-user/api/queries";
import { buildUserTree } from "../../model/tree-transform";
import type { TreeNode } from "../../model/types";
import { type ItemClickEvent } from "devextreme/ui/tree_view";
import { useFilter } from "@/features/filter/model/useFilter";

// Mock data (commented out — using real API GET /sys/user)
// import { data } from "../../model/mock";

/** 트리에서 조건에 맞는 마지막 노드 (같은 이름이면 가장 나중 것) */
function findLastNode(
  nodes: TreeNode[],
  match: (node: TreeNode) => boolean,
): TreeNode | null {
  let found: TreeNode | null = null;
  const walk = (list: TreeNode[]) => {
    list.forEach((node) => {
      if (match(node)) found = node;
      if (node.items?.length) walk(node.items);
    });
  };
  walk(nodes);
  return found;
}

/** 이동한 항목을 잠깐 강조하는 클래스 — styles.scss */
const FLASH_CLASS = "tree-item--flash";

/** 그룹 메뉴(유저추가 · 수정 · 그룹삭제)의 높이 — 버튼 28 × 3 + 테두리 2 (styles.scss) */
const GROUP_MENU_HEIGHT = 86;
/** 점 세 개 버튼과 메뉴 사이 */
const GROUP_MENU_GAP = 4;

/** 메뉴 자리 — 버튼 아래에 열면 `top`, 위로 열면 `bottom` (화면 고정 좌표) */
type GroupMenuPosition = { left: number; top?: number; bottom?: number };

/**
 * 트리 항목까지 스크롤하고 잠깐 강조한다.
 * 저장 직후에는 트리가 새 목록·선택으로 다시 그려지는 중이라 항목이 아직
 * 없거나, 그려진 뒤 스크롤이 맨 위로 돌아간다 — 항목이 나타날 때까지 짧게
 * 기다리고, 잠시 뒤 한 번 더 보이는지 확인한다. (정리 함수로 취소하지 않는다:
 * 선택을 바꾸는 순간 effect 가 다시 돌며 예약이 지워졌다)
 */
function revealNode(
  root: HTMLElement | null,
  id: string,
  select: (id: string) => void,
  tries = 0,
) {
  const itemEl = root
    ?.querySelector(`[data-item-id="${CSS.escape(id)}"]`)
    ?.querySelector<HTMLElement>(".dx-treeview-item");
  if (!itemEl) {
    if (tries < 20)
      window.setTimeout(() => revealNode(root, id, select, tries + 1), 50);
    return;
  }
  // `selectedItemKeys` 만 바꿔서는 새로 그려진 트리에 선택 표시가 붙지 않았다
  // — 항목이 그려진 뒤 트리에 직접 고르게 한다
  select(id);
  // 전역 smooth 스크롤이면 다음 렌더가 위치를 되돌린다 — 즉시 옮긴다
  itemEl.scrollIntoView({ block: "nearest", behavior: "instant" });
  itemEl.classList.remove(FLASH_CLASS);
  void itemEl.offsetWidth;
  itemEl.classList.add(FLASH_CLASS);
  window.setTimeout(() => itemEl.classList.remove(FLASH_CLASS), 1800);
  // 다시 그려지며 위치를 잃었으면 한 번 더 데려온다 (강조는 한 번만)
  window.setTimeout(() => {
    const again = root
      ?.querySelector(`[data-item-id="${CSS.escape(id)}"]`)
      ?.querySelector<HTMLElement>(".dx-treeview-item");
    again?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, 400);
}

export const UserList = () => {
  const {
    activeBtn,
    setSelectedNode,
    selectedItemKeys,
    startUserAdd,
    pendingFocus,
    setPendingFocus,
  } = useUserManagement();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const treeRef = useRef<TreeViewRef>(null);
  const search = useFilter((s) => s.values.search ?? "");
  const [menuNode, setMenuNode] = useState<TreeNode | null>(null);
  const [menuPosition, setMenuPosition] = useState<GroupMenuPosition>({
    top: 0,
    left: 0,
  });
  const [deleteTarget, setDeleteTarget] = useState<TreeNode | null>(null);

  const { data: listData = [] } = useSysUserList();
  const { mutateAsync: deleteGroup, isPending: isDeletingGroup } =
    useDeleteSysUserGroup({
      onSuccess: () => {
        setDeleteTarget(null);
        setMenuNode(null);
      },
    });
  const treeItems = useMemo(() => {
    const items = buildUserTree(listData);
    const q = search.trim().toLowerCase();
    if (!q) return items;

    const filterNode = (node: TreeNode): TreeNode | null => {
      const children = node.items
        ?.map(filterNode)
        .filter((item): item is TreeNode => Boolean(item));
      const matched = node.text?.toLowerCase().includes(q);
      if (!matched && !children?.length) return null;
      return {
        ...node,
        expanded: Boolean(q) || node.expanded,
        items: children,
      };
    };

    return items
      .map(filterNode)
      .filter((item): item is TreeNode => Boolean(item));
  }, [listData, search]);

  /**
   * 저장한 항목을 다시 골라 그 위치까지 스크롤한다 — 목록이 다시 불러와지면
   * 트리가 새로 그려져서, 행이 많으면 방금 추가·수정한 항목을 찾을 수
   * 없었다 (2026-10-05). 목록에 나타날 때까지 기다렸다가 한 번 적용한다.
   */
  useEffect(() => {
    if (!pendingFocus) return;
    const node = findLastNode(treeItems, pendingFocus);
    if (!node) return;
    setPendingFocus(null);
    setSelectedNode({ ...node });
    revealNode(wrapperRef.current, String(node.id), (id) =>
      treeRef.current?.instance().selectItem(id),
    );
  }, [pendingFocus, treeItems, setPendingFocus, setSelectedNode]);

  // 들어오면 맨 위 항목을 골라 오른쪽 상세를 바로 보여 준다 (검수3 #69).
  // 그룹 · 유저를 추가하는 중(activeBtn)이면 건드리지 않는다
  useAutoSelectFirstRow(
    treeItems,
    selectedItemKeys.length > 0 || activeBtn != null,
    (node) => {
      setSelectedNode({ ...node });
      revealNode(wrapperRef.current, String(node.id), (id) =>
        treeRef.current?.instance().selectItem(id),
      );
    },
  );

  // 다른 메뉴에 갔다 오면 오른쪽 상세는 남아 있는데(스토어) 트리에는 선택 표시가
  // 없었다 (하산 2026-11-10) — 처음 그릴 때 한 번, 기억한 항목을 트리에 다시 고른다
  const restoredRef = useRef(false);
  useEffect(() => {
    if (restoredRef.current || treeItems.length === 0) return;
    restoredRef.current = true;
    const id = selectedItemKeys[0];
    if (id == null) return;
    revealNode(wrapperRef.current, String(id), (key) =>
      treeRef.current?.instance().selectItem(key),
    );
  }, [treeItems, selectedItemKeys]);

  const handleItemClick = (e: ItemClickEvent<TreeNode, string | number>) => {
    const item = e.itemData;
    if (item) {
      setSelectedNode({ ...item });
      // 이미 고른 항목을 한 번 더 누르면 selectByClick 이 선택을 풀어, 오른쪽에는
      // 그 항목이 열려 있는데 목록 표시만 사라졌다 — 클릭 처리가 끝난 뒤 다시
      // 고른다 (이미 골라져 있으면 아무 일도 없다) (2026-10-06)
      const { component } = e;
      window.setTimeout(() => component.selectItem(item.id));
    }
    setMenuNode(null);
  };

  const handleGroupMenuClick = (
    event: React.MouseEvent<HTMLButtonElement>,
    item: TreeNode,
  ) => {
    event.stopPropagation();
    const rect = event.currentTarget.getBoundingClientRect();
    const left = rect.right - 78;
    // 목록 맨 아래쪽 그룹은 메뉴가 화면 밖으로 나가 잘렸다 (하산 2026-11-18 수정사항 3쪽) —
    // 아래에 자리가 없으면 버튼 위로 연다. 위로 열 때는 `bottom` 으로 잡아 메뉴 아래쪽
    // 끝이 버튼 위에 붙는다
    const fitsBelow =
      rect.bottom + GROUP_MENU_GAP + GROUP_MENU_HEIGHT <= window.innerHeight;
    setMenuPosition(
      fitsBelow
        ? { top: rect.bottom + GROUP_MENU_GAP, left }
        : { bottom: window.innerHeight - rect.top + GROUP_MENU_GAP, left },
    );
    setMenuNode((current) => (current?.id === item.id ? null : item));
  };

  const handleAddUser = (item: TreeNode) => {
    startUserAdd(item.groupId);
    setMenuNode(null);
  };

  const handleEditGroup = (item: TreeNode) => {
    setSelectedNode(item);
    setMenuNode(null);
  };

  const handleDeleteConfirm = async () => {
    if (isDeletingGroup) return;
    if (!deleteTarget?.groupId) return;
    await deleteGroup({ grpId: deleteTarget.groupId });
  };

  return (
    <div className="user-list__wrapper panel panel--list">
      {/* 마스터 리스트라 헤더에 인쇄 (유진선 2026-08-05: 제목 | 전체 N건 + 인쇄) */}
      <PanelHeader title="사용자 목록" count={listData.length} />
      {/* VER.3 [1003]: 그룹 추가·유저 추가는 리본으로 이동 (Figma 6227:68721) */}
      <div className="user-list__treeview-wrapper" ref={wrapperRef}>
        <TreeView
          ref={treeRef}
          className="user-list__treeview"
          items={treeItems}
          dataStructure="tree"
          displayExpr="text"
          keyExpr="id"
          expandedExpr="expanded"
          expandIcon="chevrondown"
          expandEvent="click"
          selectedItemKeys={selectedItemKeys}
          selectByClick
          selectionMode="single"
          // 시안 스크롤바(굵기 20 · 양 끝 화살표)는 index.scss 의 ::-webkit-scrollbar 로 그린다.
          // TreeView 가 직접 그리는 가는 막대는 그 규칙을 타지 않아 브라우저 스크롤을 쓴다
          // (유진선 2026-10-30: 리스트 스크롤이 시안과 다름)
          useNativeScrolling
          onItemClick={handleItemClick}
          itemRender={(item: TreeNode) => (
            <div
              className={`tree-item tree-item--${item.type} ${menuNode?.id === item.id ? "tree-item--menu-open" : ""}`}
            >
              <span className="tree-item__left">
                {/* 시안(6227:69073 · 69089) — 그룹 `Icon/Folder` 20 #0075FF, 유저 `Icon/File` 16 #414956 */}
                {item.type === "folder" ? <Folder20Icon /> : <File16Icon />}
                <span>{item.text}</span>
              </span>

              {item.type === "folder" && (
                <span className="tree-item__menu-wrapper">
                  {/* 점 세 개는 시안 그림(6227:69077, #B4B5B9)을 배경으로 그린다 */}
                  <button
                    className="tree-item__actions"
                    type="button"
                    aria-label="그룹 메뉴"
                    onClick={(event) => handleGroupMenuClick(event, item)}
                  />
                </span>
              )}
            </div>
          )}
        />
      </div>
      {menuNode && (
        <div
          className="user-list__floating-menu"
          style={menuPosition}
        >
          <button type="button" onClick={() => handleAddUser(menuNode)}>
            유저추가
          </button>
          <button type="button" onClick={() => handleEditGroup(menuNode)}>
            수정
          </button>
          <button type="button" onClick={() => setDeleteTarget(menuNode)}>
            그룹삭제
          </button>
        </div>
      )}
      <ConfirmPopup
        isOpen={Boolean(deleteTarget)}
        btnCount="double"
        text="그룹을 삭제하시겠습니까?"
        okText={isDeletingGroup ? "삭제 중..." : "삭제"}
        cancelText="취소"
        onCancel={() => {
          if (!isDeletingGroup) setDeleteTarget(null);
        }}
        onConfirm={handleDeleteConfirm}
        confirmDisabled={isDeletingGroup}
        cancelDisabled={isDeletingGroup}
      />
    </div>
  );
};
