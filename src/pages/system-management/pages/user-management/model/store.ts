import { create } from "zustand";
import type { UserManagementStore } from "./types";

export const useUserManagement = create<UserManagementStore>((set) => ({
  activeBtn: null,
  setActiveBtn: (payload) =>
    set({
      activeBtn: payload,
      selectedNode: null,
      selectedItemKeys: [],
      newUserParentGroupId: undefined,
    }),
  startUserAdd: (parentGroupId) =>
    set({
      activeBtn: "user",
      selectedNode: null,
      selectedItemKeys: [],
      newUserParentGroupId: parentGroupId,
    }),

  selectedNode: null,
  setSelectedNode: (payload) =>
    set({
      selectedNode: payload,
      activeBtn: null,
      selectedItemKeys: payload ? [payload.id] : [],
      newUserParentGroupId: undefined,
    }),

  selectedItemKeys: [],
  setSelectedItemKeys: (payload) => set({ selectedItemKeys: payload }),
  newUserParentGroupId: undefined,

  clearSelection: () =>
    set({
      activeBtn: null,
      selectedNode: null,
      selectedItemKeys: [],
      newUserParentGroupId: undefined,
    }),

  saveAction: null,
  setSaveAction: (payload) => set({ saveAction: payload }),

  pendingFocus: null,
  setPendingFocus: (payload) => set({ pendingFocus: payload }),
}));
