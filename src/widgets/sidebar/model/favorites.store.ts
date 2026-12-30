import { create } from "zustand";
import type { SidebarItem } from "./types";
import { restoreMenus } from "./sidebar-sync";

/**
 * VER.3 C-3: 즐겨찾기(Favorites) 스토어.
 * 자주 쓰는 메뉴를 즐겨찾기에 담아 탭 바 ⭐ 드롭다운에서 빠르게 연다.
 * localStorage 에 저장돼 브라우저를 닫아도 유지된다 (열린 탭은 sessionStorage).
 */
const STORAGE_KEY = "favorite-tabs";

const load = (): SidebarItem[] => {
  try {
    return restoreMenus(localStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
};

const persist = (items: SidebarItem[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
};

type FavoritesStore = {
  favorites: SidebarItem[];
  /** 있으면 제거, 없으면 추가 (토글) */
  toggleFavorite: (item: SidebarItem) => void;
  removeFavorite: (id: string) => void;
};

export const useFavoritesStore = create<FavoritesStore>((set) => ({
  favorites: load(),
  toggleFavorite: (item) =>
    set((state) => {
      const exists = state.favorites.some((f) => f.id === item.id);
      const favorites = exists
        ? state.favorites.filter((f) => f.id !== item.id)
        : [...state.favorites, item];
      persist(favorites);
      return { favorites };
    }),
  removeFavorite: (id) =>
    set((state) => {
      const favorites = state.favorites.filter((f) => f.id !== id);
      persist(favorites);
      return { favorites };
    }),
}));
