import type { CdEqMoldLinkItem } from "../api/types";
import type { EquipmentRow, MoldRow } from "./types";

/** user-management `TreeNode` bilan mos: folder = 설비, file = 연계 금형 */
export type EqMoldTreeNode = {
  id: string;
  text: string;
  type: "folder" | "file";
  expanded?: boolean;
  items?: EqMoldTreeNode[];
  moldCd?: string;
  moldSeq?: number;
};

export function buildEqMoldTree(
  eq: EquipmentRow | null,
  linkItems: CdEqMoldLinkItem[],
  moldLookup: Map<string, MoldRow>,
): EqMoldTreeNode[] {
  if (!eq) return [];

  const children: EqMoldTreeNode[] = linkItems.map((it, i) => {
    const mk = `${it.moldCd}::${it.moldSeq}`;
    const m = moldLookup.get(mk);
    const text =
      it.nm.trim() !== ""
        ? it.nm
        : m
          ? `${m.moldNo} · ${m.moldNm}`
          : `${it.moldCd} · ${it.moldSeq}`;
    return {
      id: `mold-${eq.id}-${it.moldCd}-${it.moldSeq}-${i}`,
      text,
      type: "file",
      moldCd: it.moldCd,
      moldSeq: it.moldSeq,
    };
  });

  const root: EqMoldTreeNode = {
    id: `eq-root-${eq.id}`,
    text: `${eq.eqNm} ${eq.eqNo}`,
    type: "folder",
    expanded: true,
    items: children,
  };

  return [root];
}

export function findEqMoldNode(
  nodes: EqMoldTreeNode[],
  id: string,
): EqMoldTreeNode | undefined {
  for (const n of nodes) {
    if (String(n.id) === id) return n;
    if (n.items?.length) {
      const found = findEqMoldNode(n.items, id);
      if (found) return found;
    }
  }
  return undefined;
}
