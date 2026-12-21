import { isSysUserGroup, type SysUserListItem } from "@/entities/sys-user";
import type { TreeNode } from "./types";

/**
 * Converts flat GET /sys/user list (groups + users) into a tree for TreeView.
 * Groups: isGroup truthy, key = grpId, parent = prntGrpId.
 * Users: have usrId, parent = grpId.
 */
export function buildUserTree(items: SysUserListItem[]): TreeNode[] {
  const groups = items.filter(isSysUserGroup);
  const users = items.filter(
    (x) => !isSysUserGroup(x) && x.usrId != null && x.usrId !== "",
  );

  const groupMap = new Map<string, TreeNode>();
  groups.forEach((g) => {
    groupMap.set(g.grpId, {
      id: `grp-${g.grpId}`,
      text: g.grpNm,
      type: "folder",
      expanded: true,
      items: [],
      groupId: g.grpId,
      groupName: g.grpNm,
      groupDesc: g.grpDesc ?? "",
      parentGroup: g.prntGrpId ?? "",
    });
  });

  users.forEach((u) => {
    const userId = u.usrId;
    if (!userId) return;
    const node: TreeNode = {
      id: `usr-${userId}`,
      text: `${userId} ${u.usrN1stNm ?? ""}`.trim(),
      type: "file",
      userId,
      name: u.usrN1stNm,
    };
    const parentId = u.prntGrpId?.trim() || u.grpId;
    const parent = groupMap.get(parentId);
    if (parent) {
      if (!parent.items) parent.items = [];
      parent.items.push(node);
    } else {
      const orphanGroup: TreeNode = {
        id: `grp-${u.grpId}`,
        text: u.grpId,
        type: "folder",
        expanded: true,
        items: [node],
      };
      if (!groupMap.has(u.grpId)) groupMap.set(u.grpId, orphanGroup);
      else groupMap.get(u.grpId)!.items!.push(node);
    }
  });

  const roots: TreeNode[] = [];
  groups.forEach((g) => {
    const node = groupMap.get(g.grpId)!;
    const parentId = g.prntGrpId?.trim() ?? "";
    if (!parentId) {
      roots.push(node);
    } else {
      const parent = groupMap.get(parentId);
      if (parent) {
        if (!parent.items) parent.items = [];
        parent.items.push(node);
      } else {
        roots.push(node);
      }
    }
  });

  const addCountToGroup = (n: TreeNode): number => {
    if (n.type === "file") return 1;
    let count = 0;
    if (n.items) {
      n.items.forEach((c) => (count += addCountToGroup(c)));
      if (count > 0) n.text = `${n.text?.replace(/\s*\(\d+\)\s*$/, "") ?? ""} (${count})`;
    }
    return count;
  };
  roots.forEach(addCountToGroup);

  return roots;
}
