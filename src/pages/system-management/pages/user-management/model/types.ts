export type ActiveBtnType = "group" | "user" | null;

/** Tree node as returned from tree (folder = group, file = user) */
export type TreeNode = {
  id: number | string;
  text: string;
  type: "folder" | "file";
  expanded?: boolean;
  items?: TreeNode[];
  // Group detail (when type === "folder")
  groupName?: string;
  groupDesc?: string;
  parentGroup?: string;
  groupId?: string;
  // User detail (when type === "file")
  userId?: string;
  name?: string;
  workplace?: string;
  department?: string;
  joiningDate?: string;
  quitDate?: string;
  address?: string;
  cellPhone?: string;
  email?: string;
  phoneNumber?: string;
  position?: string;
};

export type UserManagementStore = {
  activeBtn: ActiveBtnType;
  setActiveBtn: (payload: ActiveBtnType) => void;
  startUserAdd: (parentGroupId?: string) => void;
  /** Selected tree node (group or user) when clicking in tree; null when adding new via header buttons */
  selectedNode: TreeNode | null;
  setSelectedNode: (payload: TreeNode | null) => void;
  /** Sync selected node with tree highlight */
  selectedItemKeys: (number | string)[];
  setSelectedItemKeys: (payload: (number | string)[]) => void;
  newUserParentGroupId?: string;

  clearSelection: () => void;

  /**
   * VER.3 [1003] — 저장 버튼이 리본으로 올라갔지만 제출은 상세 폼이 알고 있다.
   * 상세 패널이 여기에 올려 두고 Page 가 리본에 연결한다.
   */
  saveAction: { submit: () => void; canSave: boolean } | null;
  setSaveAction: (payload: { submit: () => void; canSave: boolean } | null) => void;

  /**
   * 저장 직후 다시 고를 노드. 목록이 다시 불러와진 뒤 트리에서 찾아 선택하고
   * 그 위치까지 스크롤한다 (2026-10-05: 추가·수정한 항목을 목록에서 찾을 수
   * 없었다). 새 그룹은 서버가 번호를 매겨서 키 대신 조건으로 찾는다.
   */
  pendingFocus: ((node: TreeNode) => boolean) | null;
  setPendingFocus: (payload: ((node: TreeNode) => boolean) | null) => void;
};
