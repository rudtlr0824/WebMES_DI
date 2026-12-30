import type { SidebarItem } from "./types";
import { linkedMenus } from "./sidebar.data";

export function restoreMenus(raw: string | null): SidebarItem[] {
  if (!raw) return [];
  try {
    const saved: unknown = JSON.parse(raw);
    return (Array.isArray(saved) ? saved : [saved])
      .map((item) => linkedMenus.get(item?.id))
      .filter((item): item is SidebarItem => Boolean(item));
  } catch {
    return [];
  }
}

export function normalizePathname(pathname: string): string {
  if (!pathname) return "/";
  return pathname.replace(/\/$/, "") || "/";
}

export function parseLocalStorageJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

/** URL → sidebar bandi: to‘liq mos, keyin eng uzun path prefix. */
export function findSidebarItemByPathname(
  pathname: string,
  items: SidebarItem[],
): SidebarItem | null {
  const norm = normalizePathname(pathname);
  const withPath = items.filter((i): i is SidebarItem & { path: string } =>
    Boolean(i.path?.trim()),
  );
  const exact = withPath.find((i) => normalizePathname(i.path) === norm);
  if (exact) return exact;

  let best: SidebarItem | null = null;
  let bestLen = -1;
  for (const item of withPath) {
    const p = normalizePathname(item.path);
    if (p === "/" && norm !== "/") continue;
    const ok = norm === p || (p !== "/" && norm.startsWith(`${p}/`));
    if (ok && p.length > bestLen) {
      bestLen = p.length;
      best = item;
    }
  }
  return best;
}

/** Ota zanjir id lari (ildiz → …, expandItem tartibi). */
export function getExpandedAncestorKeys(
  itemId: string,
  items: SidebarItem[],
): string[] {
  const byId = new Map(items.map((i) => [i.id, i] as const));
  const chain: string[] = [];
  let cur = byId.get(itemId);
  while (cur?.categoryId) {
    chain.push(cur.categoryId);
    cur = byId.get(cur.categoryId);
  }
  return chain.reverse();
}
